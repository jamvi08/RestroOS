import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { blockUnlessApproved } from "@/lib/approval";
import { isLang } from "@/i18n";
import { errMsg } from "@/i18n/server";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: await errMsg("loginAgain") }, { status: 401 });
    }

    const user = await prisma.users.findUnique({
      where: { id: session.user.id },
      include: { restaurants: true }
    });

    if (!user || !user.restaurants) {
      return NextResponse.json({ message: await errMsg("noAccess") }, { status: 404 });
    }

    const notApproved = await blockUnlessApproved(user.restaurantId!);
    if (notApproved) return notApproved;

    // Format to match what the frontend expects
    const profile = {
      ...user.restaurants,
      ownerName: user.name, // Mix in ownerName from user
      logoUrl: user.restaurants.logo, // Map logo to logoUrl
    };

    return NextResponse.json(profile);
  } catch (error) {
    return NextResponse.json({ message: await errMsg("generic") }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: await errMsg("loginAgain") }, { status: 401 });
    }

    const body = await req.json();
    const { name, ownerName, phone, address, logoUrl, customerOtp, defaultLang, taxRate } = body;

    const user = await prisma.users.findUnique({ where: { id: session.user.id } });
    if (!user || !user.restaurantId) {
      return NextResponse.json({ message: await errMsg("noAccess") }, { status: 404 });
    }
    if (user.role !== "ADMIN" && user.role !== "MANAGER") {
      return NextResponse.json({ message: await errMsg("onlyManagers") }, { status: 403 });
    }

    const notApproved = await blockUnlessApproved(user.restaurantId);
    if (notApproved) return notApproved;

    const updatedRestaurant = await prisma.restaurants.update({
      where: { id: user.restaurantId },
      data: {
        name,
        phone,
        address,
        ...(logoUrl && { logo: logoUrl }),
        ...(["OFF", "OPTIONAL", "REQUIRED"].includes(customerOtp) && { customerOtp }),
        ...(isLang(defaultLang) && { defaultLang }),
        // Used for new orders only; each order keeps the rate it was placed with
        ...(typeof taxRate === "number" && taxRate >= 0 && taxRate <= 40 && { taxRate }),
      },
    });

    if (ownerName) {
      await prisma.users.update({
        where: { id: user.id },
        data: { name: ownerName }
      });
    }

    return NextResponse.json({ ...updatedRestaurant, ownerName, logoUrl: updatedRestaurant.logo });
  } catch (error) {
    console.error("Update error:", error);
    return NextResponse.json({ message: await errMsg("generic") }, { status: 500 });
  }
}
