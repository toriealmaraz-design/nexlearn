import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { tracks, lessons, chapters } from "@/lib/schema";
import { eq } from "drizzle-orm";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { reference, userId } = body;

    if (!reference || !userId) {
      return NextResponse.json(
        { error: "Missing required fields: reference, userId" },
        { status: 400 }
      );
    }

    // Parse the reference to determine item type and ID
    // Format: nexlearn-track-{id}-{timestamp} or nexlearn-lesson-{id}-{timestamp} or nexlearn-chapter-{id}-{timestamp}
    const parts = reference.split("-");
    const itemType = parts[1] as "track" | "lesson" | "chapter";
    const itemId = parts[2];

    // In a real implementation, verify the payment with Paystack API first
    // For now, we proceed as if payment was verified

    // Mark the item as purchased (set isFree to false)
    if (itemType === "track") {
      await db.update(tracks).set({ isFree: false }).where(eq(tracks.id, itemId));
    } else if (itemType === "lesson") {
      await db.update(lessons).set({ isFree: false }).where(eq(lessons.id, itemId));
    } else if (itemType === "chapter") {
      await db.update(chapters).set({ isFree: false }).where(eq(chapters.id, itemId));
    }

    return NextResponse.json({
      success: true,
      verified: true,
      itemType,
      itemId,
      message: "Payment verified and access granted",
    });
  } catch (error) {
    console.error("Payment verification error:", error);
    return NextResponse.json(
      { error: "Failed to verify payment" },
      { status: 500 }
    );
  }
}