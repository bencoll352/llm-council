import { createClient } from "npm:@blinkdotnew/sdk";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, content-type",
};

async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const projectId = Deno.env.get("BLINK_PROJECT_ID")!;
    const secretKey = Deno.env.get("BLINK_SECRET_KEY")!;
    const blink = createClient({ projectId, secretKey });

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), { status: 401, headers: corsHeaders });
    }

    const auth = await blink.auth.verifyToken(authHeader);
    if (!auth.valid) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });
    }

    const { conversationId, content } = await req.json();
    if (!conversationId || !content) {
      return new Response(JSON.stringify({ error: "Missing parameters" }), { status: 400, headers: corsHeaders });
    }

    // Models for Stage 1
    const models = [
      "google/gemini-3-flash",
      "google/gemini-3-pro",
      "openai/gpt-4.1-mini"
    ];

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const sendEvent = (type: string, data: any) => {
          controller.enqueue(encoder.encode(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`));
        };

        try {
          // --- STAGE 1: Collect Responses ---
          sendEvent("stage1_start", { message: "Collecting responses from council models..." });
          
          const stage1Promises = models.map(async (model) => {
            try {
              const { text } = await blink.ai.generateText({
                model,
                messages: [{ role: "user", content }],
              });
              return { model, response: text };
            } catch (err) {
              console.error(`Error from ${model}:`, err);
              return { model, response: `Error: ${err.message}` };
            }
          });

          const stage1Results = await Promise.all(stage1Promises);
          sendEvent("stage1_complete", stage1Results);

          // --- STAGE 2: Peer Rankings ---
          sendEvent("stage2_start", { message: "Peer review in progress..." });

          const labels = ["A", "B", "C"];
          const responsesText = stage1Results.map((res, i) => `Response ${labels[i]}:\n${res.response}`).join("\n\n");
          const labelToModel = labels.reduce((acc, label, i) => {
            acc[`Response ${label}`] = stage1Results[i].model;
            return acc;
          }, {} as Record<string, string>);

          const rankingPrompt = `You are evaluating responses to the following question: "${content}"\n\nHere are the responses (anonymized):\n\n${responsesText}\n\nTask:\n1. Evaluate each response individually.\n2. Provide a FINAL RANKING section at the end formatted EXACTLY as:\nFINAL RANKING:\n1. Response C\n2. Response A\n3. Response B`;

          const stage2Promises = models.map(async (model) => {
            try {
              const { text } = await blink.ai.generateText({
                model,
                messages: [{ role: "user", content: rankingPrompt }],
              });
              return { model, ranking: text };
            } catch (err) {
              return { model, ranking: `Error: ${err.message}` };
            }
          });

          const stage2Results = await Promise.all(stage2Promises);
          sendEvent("stage2_complete", { stage2Results, labelToModel });

          // --- STAGE 3: Final Synthesis ---
          sendEvent("stage3_start", { message: "Chairman synthesizing final answer..." });

          const stage1Summary = stage1Results.map(r => `Model ${r.model}:\n${r.response}`).join("\n\n");
          const stage2Summary = stage2Results.map(r => `Review by ${r.model}:\n${r.ranking}`).join("\n\n");

          const chairmanPrompt = `As the Council Chairman, synthesize the final answer based on the following council deliberation:\n\nOriginal Question: ${content}\n\nStage 1 Responses:\n${stage1Summary}\n\nStage 2 Peer Reviews:\n${stage2Summary}\n\nProvide the final comprehensive answer:`;

          const { text: finalAnswer } = await blink.ai.generateText({
            model: "google/gemini-3-pro",
            messages: [{ role: "user", content: chairmanPrompt }],
          });

          sendEvent("stage3_complete", finalAnswer);

          // Save to database
          await blink.db.messages.create({
            id: crypto.randomUUID(),
            conversationId,
            userId: auth.userId,
            role: "assistant",
            content: finalAnswer,
            stage1Data: JSON.stringify(stage1Results),
            stage2Data: JSON.stringify(stage2Results),
            stage3Data: JSON.stringify(finalAnswer),
            metadata: JSON.stringify({ labelToModel }),
          });

          sendEvent("complete", { message: "Process complete" });
          controller.close();
        } catch (err) {
          sendEvent("error", { message: err.message });
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });

  } catch (error) {
    console.error("Error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}

Deno.serve(handler);
