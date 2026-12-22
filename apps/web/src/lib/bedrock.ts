import {
  BedrockRuntimeClient,
  ConverseCommand,
} from "@aws-sdk/client-bedrock-runtime";

const region = process.env.AWS_REGION ?? "us-east-2";
export const BEDROCK_MODEL_ID =
  process.env.BEDROCK_MODEL_ID ?? "amazon.nova-lite-v1:0";

export const bedrockClient = new BedrockRuntimeClient({
  region,
  ...(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
    ? {
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        },
      }
    : {}),
});

export async function askBedrock(
  systemPrompt: string,
  userMessage: string,
  maxTokens = 500
): Promise<string> {
  const command = new ConverseCommand({
    modelId: BEDROCK_MODEL_ID,
    system: [{ text: systemPrompt }],
    messages: [
      {
        role: "user",
        content: [{ text: userMessage }],
      },
    ],
    inferenceConfig: {
      maxTokens,
      temperature: 0.4,
    },
  });

  const response = await bedrockClient.send(command);
  const textBlock = response.output?.message?.content?.find(
    (block) => "text" in block
  );
  return textBlock?.text ?? "No se pudo generar una respuesta.";
}
