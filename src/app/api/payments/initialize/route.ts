import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { tracks, lessons, chapters, userPurchases } from "@/lib/schema";
import { and, eq } from "drizzle-orm";

type PaymentItem = {
  isFree: boolean;
  price: number;
  title: string;
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { itemId, itemType, userId, callbackUrl } = body;

    if (!itemId || !itemType || !userId) {
      return NextResponse.json(
        { error: "Missing required fields: itemId, itemType, userId" },
        { status: 400 }
      );
    }

    // Validate itemType
    const validTypes = ["track", "lesson", "chapter"] as const;
    if (!validTypes.includes(itemType)) {
      return NextResponse.json(
        { error: "Invalid itemType. Must be one of: track, lesson, chapter" },
        { status: 400 }
      );
    }

    // Clamp price to max 10,000 GH₵
    const maxPrice = 10_000;

    let paymentRequired = false;
    let amount = 0;
    let title = "";
    let description = "";

    if (itemType === "track") {
      const [track] = await db
        .select({
          isFree: tracks.isFree,
          price: tracks.price,
          title: tracks.title,
        })
        .from(tracks)
        .where(eq(tracks.id, itemId));

      if (!track) {
        return NextResponse.json({ error: "Track not found" }, { status: 404 });
      }

      paymentRequired = !track.isFree;
      amount = Math.min(track.price ?? 0, maxPrice);
      title = track.isFree
        ? "Free track access"
        : `Access to track: ${track.title}`;
      description = track.isFree
        ? "Free track access"
        : `Access to track: ${track.title}`;
    } else if (itemType === "lesson") {
      const [lesson] = await db
        .select({
          isFree: lessons.isFree,
          price: lessons.price,
          title: lessons.title,
        })
        .from(lessons)
        .where(eq(lessons.id, itemId));

      if (!lesson) {
        return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
      }

      paymentRequired = !lesson.isFree;
      amount = Math.min(lesson.price ?? 0, maxPrice);
      title = lesson.isFree
        ? "Free lesson access"
        : `Access to lesson: ${lesson.title}`;
      description = lesson.isFree
        ? "Free lesson access"
        : `Access to lesson: ${lesson.title}`;
    } else if (itemType === "chapter") {
      const [chapter] = await db
        .select({
          isFree: chapters.isFree,
          price: chapters.price,
          title: chapters.title,
        })
        .from(chapters)
        .where(eq(chapters.id, itemId));

      if (!chapter) {
        return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
      }

      paymentRequired = !chapter.isFree;
      amount = Math.min(chapter.price ?? 0, maxPrice);
      title = chapter.isFree
        ? "Free chapter access"
        : `Access to chapter: ${chapter.title}`;
      description = chapter.isFree
        ? "Free chapter access"
        : `Access to chapter: ${chapter.title}`;
    }

    // Record the purchase in userPurchases (pending verification)
    const priceInGHS = amount;
    await db.insert(userPurchases).values({
      userId,
      itemType,
      itemId,
      pricePaid: priceInGHS,
      verified: false,
    });

    // Prepare payment data for Paystack
    // Amount is in kobo (GHS * 100), minimum 100 GHS
    const amountInKobo = Math.max(100, amount * 100);

    const paymentData = {
      email: undefined, // Will be set by frontend
      amount: amountInKobo,
      title: title,
      description: description,
      callback_url: callbackUrl || "https://nexlearn.example.com/verify-payment",
      ref: `nexlearn-${itemType}-${itemId}-${Date.now()}`,
      currency: "GHS",
    };

    return NextResponse.json({
      success: true,
      paymentRequired,
      amount,
      amountInKobo,
      paymentData,
      requiresPayment: paymentRequired,
    });
  } catch (error) {
    console.error("Payment initialization error:", error);
    return NextResponse.json(
      { error: "Failed to initialize payment" },
      { status: 500 }
    );
  }
}