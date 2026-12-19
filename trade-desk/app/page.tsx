"use client";

import { FormEvent, useMemo, useRef, useState } from "react";

type Bubble = {
  role: "you" | "analyst";
  text: string;
};

function newSessionKey(): string {
  return `desk:${crypto.randomUUID()}`;
}

function buildBrief(form: FormData): string {
  const instrument = String(form.get("instrument") ?? "").trim();
  const timeframe = String(form.get("timeframe") ?? "").trim();
  const side = String(form.get("side") ?? "").trim();
  const thesis = String(form.get("thesis") ?? "").trim();
  const consensus = String(form.get("consensus") ?? "").trim();
  const invalidation = String(form.get("invalidation") ?? "").trim();
  const entry = String(form.get("entry") ?? "").trim();
  const stop = String(form.get("stop") ?? "").trim();
  const target = String(form.get("target") ?? "").trim();
  const notes = String(form.get("notes") ?? "").trim();

  const lines = [
    "请按交易底层逻辑和心理预期分析下面这个盘面。只用我给出的事实，不要编造实时价格。",
    instrument ? `品种: ${instrument}` : "",
    timeframe ? `周期: ${timeframe}` : "",
    side ? `方向: ${side}` : "",
    thesis ? `论点: ${thesis}` : "",
    consensus ? `市场共识: ${consensus}` : "",
    invalidation ? `失效条件: ${invalidation}` : "",
    entry || stop || target
      ? `价格: 入场 ${entry || "未给"}，止损 ${stop || "未给"}，目标 ${target || "未给"}`
      : "",
    notes ? `补充: ${notes}` : "",
  ].filter(Boolean);

  return lines.join("\n");
}

async function waitForReply(sessionId: string): Promise<string> {
  let after = -1;
  let text = "";
  for (let step = 0; step < 40; step += 1) {
    const response = await fetch(
      `/api/events?sessionId=${encodeURIComponent(sessionId)}&after=${after}`,
    );
    const body = (await response.json()) as {
      error?: string;
      lastIndex?: number;
      text?: string;
      done?: boolean;
      failed?: string | null;
    };
    if (!response.ok) {
      throw new Error(body.error || "读取分析失败");
    }
    if (typeof body.lastIndex === "number") {
      after = body.lastIndex;
    }
    if (body.text) {
      text = body.text;
    }
    if (body.failed) {
      throw new Error(body.failed);
    }
    if (body.done) {
      return text || "分析结束，但没有返回正文。";
    }
  }
  throw new Error("等待分析超时。");
}

export default function DeskPage() {
  const sessionKey = useMemo(() => newSessionKey(), []);
  const [thread, setThread] = useState<Bubble[]>([]);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState("把盘面写在左边，或直接在下方提问。");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [continuationToken, setContinuationToken] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "running" | "ready" | "failed">("idle");
  const formRef = useRef<HTMLFormElement>(null);

  async function send(message: string) {
    const trimmed = message.trim();
    if (!trimmed || busy) {
      return;
    }
    setBusy(true);
    setError(false);
    setPhase("running");
    setStatus("分析进行中…");
    setThread((current) => [...current, { role: "you", text: trimmed }]);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          sessionKey,
          sessionId,
          continuationToken,
        }),
      });
      const body = (await response.json()) as {
        error?: string;
        sessionId?: string;
        continuationToken?: string | null;
      };
      if (!response.ok || !body.sessionId) {
        throw new Error(body.error || "分析请求没有被接受");
      }
      setSessionId(body.sessionId);
      setContinuationToken(body.continuationToken ?? null);
      const reply = await waitForReply(body.sessionId);
      setThread((current) => [...current, { role: "analyst", text: reply }]);
      setPhase("ready");
      setStatus("可以继续追问失效条件、拥挤方向或预期差。");
    } catch (caught) {
      const text = caught instanceof Error ? caught.message : "分析失败";
      setError(true);
      setPhase("failed");
      setStatus(text);
    } finally {
      setBusy(false);
    }
  }

  async function onBrief(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await send(buildBrief(form));
  }

  async function onFollowUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft;
    setDraft("");
    await send(message);
  }

  return (
    <main className="desk">
      <header className="top">
        <div>
          <h1>交易分析台</h1>
          <p>
            拆开盘面里谁在付钱、什么预期已经计入价格，以及人群可能错在哪里。只做分析，不构成投资建议。
          </p>
        </div>
        <div className="badge">
          {phase === "running"
            ? "分析中"
            : phase === "ready"
              ? "可以追问"
              : phase === "failed"
                ? "这次没有完成"
                : sessionId
                  ? "会话已建立"
                  : "尚未开始"}
        </div>
      </header>

      <div className="grid">
        <form className="panel" ref={formRef} onSubmit={onBrief}>
          <h2>盘面简述</h2>
          <label>
            品种
            <input name="instrument" placeholder="例如 EXAMPLE" />
          </label>
          <div className="row">
            <label>
              周期
              <input name="timeframe" placeholder="本交易时段" />
            </label>
            <label>
              方向
              <select name="side" defaultValue="">
                <option value="">未定</option>
                <option value="long">多</option>
                <option value="short">空</option>
                <option value="flat">观望</option>
              </select>
            </label>
          </div>
          <label>
            论点
            <textarea name="thesis" placeholder="价格为什么动，你看到了什么" />
          </label>
          <label>
            市场共识
            <input name="consensus" placeholder="多数人正在相信什么" />
          </label>
          <label>
            失效条件
            <input name="invalidation" placeholder="什么情况说明这个判断错了" />
          </label>
          <div className="row">
            <label>
              入场
              <input name="entry" inputMode="decimal" placeholder="可选" />
            </label>
            <label>
              止损
              <input name="stop" inputMode="decimal" placeholder="可选" />
            </label>
          </div>
          <label>
            目标
            <input name="target" inputMode="decimal" placeholder="可选" />
          </label>
          <label>
            补充
            <textarea name="notes" placeholder="盘口、新闻或你自己的仓位感受" />
          </label>
          <div className="actions">
            <button type="submit" disabled={busy}>
              开始分析
            </button>
            <button
              className="secondary"
              type="button"
              disabled={busy}
              onClick={() => {
                const form = formRef.current;
                if (!form) {
                  return;
                }
                const set = (name: string, value: string) => {
                  const field = form.elements.namedItem(name);
                  if (
                    field instanceof HTMLInputElement ||
                    field instanceof HTMLTextAreaElement ||
                    field instanceof HTMLSelectElement
                  ) {
                    field.value = value;
                  }
                };
                set("instrument", "EXAMPLE");
                set("timeframe", "本交易时段");
                set("side", "long");
                set("thesis", "价格冲到 102 后没有站住，追高的人现在偏被动。");
                set("consensus", "突破还会延续。");
                set("invalidation", "价格重新接受在 102 上方。");
                set("entry", "100.5");
                set("stop", "99.8");
                set("target", "101.6");
                set("notes", "虚构盘面，只使用这些价格。");
                setStatus("示例已填入左侧表单，确认后点开始分析。");
                setError(false);
              }}
            >
              填入示例
            </button>
          </div>
        </form>

        <section className="panel">
          <h2>对话</h2>
          <div className="thread">
            {thread.length === 0 ? (
              <p className="note">还没有对话。先提交一个盘面，分析会出现在这里。</p>
            ) : (
              thread.map((bubble, index) => (
                <article className="bubble" key={`${bubble.role}-${index}`}>
                  <strong>{bubble.role === "you" ? "你" : "分析"}</strong>
                  {bubble.text}
                </article>
              ))
            )}
          </div>
          <form className="composer" onSubmit={onFollowUp}>
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="继续问：谁被套住了？预期差在哪里？"
              disabled={busy}
            />
            <button type="submit" disabled={busy || draft.trim().length === 0}>
              发送追问
            </button>
          </form>
          <p className={error ? "status error" : "status"}>{status}</p>
        </section>
      </div>
    </main>
  );
}
