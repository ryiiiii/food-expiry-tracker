import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// 支払日が「実行日の前月の27日」になる項目（それ以外は実行月の1日）
const PREV_MONTH_27TH_CATEGORIES = ["家賃", "結婚式・旅行代の返済"];

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (
    process.env.CRON_SECRET &&
    authHeader !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // 実行日（cron は毎月1日 01:00 UTC）の年月。日付は UTC で扱う（フォームの日付と同じ保存形式）
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth() + 1;

    const recurring = await prisma.recurringExpense.findMany({
      where: {
        active: true,
        OR: [
          { startYear: { lt: year } },
          { startYear: year, startMonth: { lte: month } },
        ],
      },
    });

    const results: string[] = [];

    for (const r of recurring) {
      // 家賃・返済は「実行日の前月の27日」、それ以外は「実行月の1日」の日付で登録する
      const date = PREV_MONTH_27TH_CATEGORIES.includes(r.category)
        ? new Date(Date.UTC(year, month - 2, 27))
        : new Date(Date.UTC(year, month - 1, 1));
      const nextDay = new Date(date.getTime() + 24 * 60 * 60 * 1000);

      // 同じ日付・項目・支払者・金額の固定費がすでにあれば、二重に入れない
      const existing = await prisma.expense.findFirst({
        where: {
          category: r.category,
          payer: r.payer,
          amount: r.amount,
          isFixed: true,
          date: { gte: date, lt: nextDay },
        },
      });

      if (!existing) {
        await prisma.expense.create({
          data: {
            amount: r.amount,
            category: r.category,
            description: r.description ?? null,
            memo: r.memo ?? null,
            isFixed: true,
            payer: r.payer,
            date,
          },
        });
        results.push(`追加: ${r.category} ¥${r.amount}（${date.toISOString().slice(0, 10)}）`);
      } else {
        results.push(`スキップ（既存）: ${r.category}`);
      }
    }

    return NextResponse.json({ year, month, results });
  } catch (error) {
    console.error("Monthly expenses cron error:", error);
    return NextResponse.json({ error: "処理に失敗しました" }, { status: 500 });
  }
}
