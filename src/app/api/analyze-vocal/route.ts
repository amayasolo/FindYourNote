import Anthropic from '@anthropic-ai/sdk';
import { NextRequest, NextResponse } from 'next/server';
import type { DetectedNote } from '../../../components/vocal/Recorder';

type VocalStyle = 'classical' | 'rnb-soul' | 'jazz' | 'gospel' | 'country' | 'alternative';

const STYLE_CONTEXT: Record<VocalStyle, string> = {
  classical: 'classical technique (focus on breath support, vowel shape, legato phrasing, vibrato, and evenness across registers)',
  'rnb-soul': 'R&B/Soul technique (focus on melisma control, emotion, rhythmic feel, riffs, ad libs, and tonal warmth)',
  jazz: 'jazz vocal technique (focus on improvisation, tone, phrasing, note choice, rhythmic displacement, and bebop language)',
  gospel: 'gospel vocal technique (focus on power, runs and riffs, call-and-response feel, belt technique, and spirit/dynamics)',
  country: 'country vocal technique (focus on twang, vocal character, phrasing, storytelling clarity, and nasal resonance)',
  alternative: 'alternative/indie vocal technique (focus on stylistic authenticity, tonal uniqueness, emotional delivery, and breath control)',
};

const STYLE_LABELS: Record<VocalStyle, string> = {
  classical: 'Classical',
  'rnb-soul': 'R&B / Soul',
  jazz: 'Jazz',
  gospel: 'Gospel',
  country: 'Country',
  alternative: 'Alternative',
};

export async function POST(request: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: 'ANTHROPIC_API_KEY is not configured in .env.local' },
      { status: 500 },
    );
  }

  const body = await request.json() as {
    notes: DetectedNote[];
    duration: number;
    style: VocalStyle;
  };

  const { notes, duration, style } = body;

  if (!Array.isArray(notes)) {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  if (notes.length < 3) {
    return NextResponse.json({
      analysis: '**Run Not Detected**\n\nNo clear pitch was picked up. Make sure your microphone is allowed, sing close to it, and try again.',
    });
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const truncated = notes.slice(0, 60);
  const noteSequence = truncated.length > 0
    ? truncated.map((n) => `${n.note}@${n.time.toFixed(1)}s`).join(', ')
    : 'No clear pitch detected';

  const uniqueNotes = [...new Set(notes.map((n) => n.note))];
  const midiValues = notes.map((n) => n.midi);
  const lowest = midiValues.length > 0 ? notes[midiValues.indexOf(Math.min(...midiValues))].note : 'N/A';
  const highest = midiValues.length > 0 ? notes[midiValues.indexOf(Math.max(...midiValues))].note : 'N/A';

  const styleDesc = STYLE_CONTEXT[style] ?? STYLE_CONTEXT['rnb-soul'];
  const styleLabel = STYLE_LABELS[style] ?? style;

  const prompt = `You are an expert vocal coach analyzing a singer's vocal run from a ${styleLabel} perspective.

The singer recorded a run lasting approximately ${Math.round(duration)} seconds. Analyze using ${styleDesc}.

Pitch detection data:
- Note sequence (up to 60 events): ${noteSequence}
- Distinct pitches sung: ${uniqueNotes.join(', ') || 'none detected'}
- Range: ${lowest} to ${highest}
- Total pitch events: ${notes.length}

Provide coaching feedback in this exact structure (use markdown bold for section headers):

**Run Analysis**
[1-2 sentences describing what the singer appears to have sung (range, shape, density of notes]

**Strengths**
[1-2 specific positive observations, grounded in the ${styleLabel} style]

**Focus Area**
[The single most important thing to improve, specific to ${styleLabel} technique]

**Practice Exercise**
[One concrete, actionable exercise to develop this run further in the ${styleLabel} tradition]

Keep the full response under 200 words. Be warm, direct, and style-specific. If pitch data is sparse, give targeted ${styleLabel} run fundamentals.`;

  try {
    const message = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 450,
      messages: [{ role: 'user', content: prompt }],
    });

    const content = message.content[0];
    if (content.type !== 'text') {
      return NextResponse.json({ error: 'Unexpected response type from model' }, { status: 500 });
    }

    return NextResponse.json({ analysis: content.text });
  } catch (err: unknown) {
    console.error('Anthropic API error:', err);
    const message = err instanceof Error ? err.message : 'Failed to analyze recording';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
