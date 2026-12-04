import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const owner = "Urxo54";
const repository = "urxo-trading-simulator";
const workflow = "import-historical-2018-2023.yml";

export async function POST(request: Request) {
  const expectedKey = process.env.HISTORY_IMPORT_KEY;
  const token = process.env.GITHUB_ACTIONS_TOKEN;

  if (!expectedKey || !token) {
    return NextResponse.json(
      { error: "Импорт ещё не настроен: добавьте HISTORY_IMPORT_KEY и GITHUB_ACTIONS_TOKEN в переменные Layero." },
      { status: 503 },
    );
  }

  let body: { key?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Некорректный запрос." }, { status: 400 });
  }

  if (typeof body.key !== "string" || body.key.length !== expectedKey.length ||
      body.key !== expectedKey) {
    return NextResponse.json({ error: "Неверный ключ доступа." }, { status: 403 });
  }

  const response = await fetch(
    `https://api.github.com/repos/${owner}/${repository}/actions/workflows/${workflow}/dispatches`,
    {
      method: "POST",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ref: "master" }),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    const details = await response.text();
    console.error("Could not dispatch historical import workflow:", response.status, details);
    return NextResponse.json(
      { error: response.status === 404
          ? "GitHub не нашёл workflow. Убедитесь, что он уже опубликован в master."
          : "GitHub не принял задачу. Проверьте права токена Actions: write." },
      { status: 502 },
    );
  }

  return NextResponse.json({
    ok: true,
    message: "Загрузка 2018–2023 запущена на GitHub Actions.",
    workflowUrl: `https://github.com/${owner}/${repository}/actions/workflows/${workflow}`,
  }, { status: 202 });
}
