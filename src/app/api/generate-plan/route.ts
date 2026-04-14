import { groq } from '@ai-sdk/groq';
import { streamText } from 'ai';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { emergencyType, location, timestamp, id } = await req.json();

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json({ error: "GROQ API Key is missing." }, { status: 500 });
    }

    // Notice there is no 'await' needed here in the latest SDK version
    const result = streamText({
      model: groq('llama-3.3-70b-versatile'),
      system: `You are an elite, highly-trained Crisis Response AI orchestrator.
Your objective is to generate a strict, highly actionable 3-step tactical response plan for an emergency incident. 

You MUST format your response strictly in Markdown with exactly three sections:
### 1. Evacuation Route
### 2. PA System Announcement Script
### 3. Instructions for First Responders

Do not include extra greetings or fluff. Be concise, authoritative, and direct. Keep the PA script calm and clear.`,
      prompt: `EMERGENCY ALERT INCOMING:
Type: ${emergencyType}
Location: Latitude ${location?.lat}, Longitude ${location?.lng}
Time: ${timestamp}
Incident ID: ${id}

Generate the tactical plan immediately.`,
    });

    // THE FIX: Use toTextStreamResponse() instead of the deprecated toDataStreamResponse()
    return result.toTextStreamResponse();

  } catch (error: any) {
    console.error("Groq Generation Error: ", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}