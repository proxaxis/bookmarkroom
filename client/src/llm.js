// WebLLM (ブラウザ内推論) ラッパ。
// 初回はモデルウェイトをダウンロードするため時間がかかる (ブラウザのキャッシュに保存される)。
let enginePromise = null

export const DEFAULT_MODEL = 'Qwen3-4B-q4f16_1-MLC'

export function webGpuSupported() {
  return typeof navigator !== 'undefined' && !!navigator.gpu
}

export async function availableModels() {
  const { prebuiltAppConfig } = await import('@mlc-ai/web-llm')
  return prebuiltAppConfig.model_list.map((m) => m.model_id)
}

async function getEngine(model, onProgress) {
  if (!enginePromise) {
    enginePromise = import('@mlc-ai/web-llm').then((webllm) =>
      webllm.CreateMLCEngine(model, {
        initProgressCallback: (p) => onProgress?.(p),
      }),
    )
  }
  return enginePromise
}

// onProgress: (report) => void  モデルのDL/初期化進捗
// onToken: (partialText) => void  生成中のストリーミングテキスト
export async function summarizeWithWebLLM(text, { model = DEFAULT_MODEL, onProgress, onToken } = {}) {
  const engine = await getEngine(model, onProgress)
  const chunks = await engine.chat.completions.create({
    stream: true,
    messages: [
      {
        role: 'system',
        content: 'あなたはウェブページの内容を日本語で簡潔に要約するアシスタントです。',
      },
      {
        role: 'user',
        content: `以下のウェブページの内容を3〜5文で要約してください。\n\n${text}`,
      },
    ],
    temperature: 0.3,
  })
  let result = ''
  for await (const chunk of chunks) {
    result += chunk.choices[0]?.delta?.content ?? ''
    onToken?.(result)
  }
  return { content: result.trim(), model }
}

// モデルを変更したい場合に呼ぶ
export function resetEngine() {
  enginePromise = null
}
