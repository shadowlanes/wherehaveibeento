import { prisma } from "./prisma";
import { parseFlight, parseTrip } from "./validation";

type Raw = Record<string, unknown>;

// Moves a waiting travel history into the account whose verified email it was stored against.
// Safe to call on every sign-in: each history is claimed once.
export async function claimPendingImport(userId: string): Promise<boolean> {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user?.emailVerified) return false;
    const email = user.email.toLowerCase();

    return prisma.$transaction(async (tx) => {
        const { count } = await tx.pendingImport.updateMany({
            where: { email, claimedAt: null },
            data: { claimedAt: new Date() }
        });
        if (count === 0) return false;

        const pending = await tx.pendingImport.findUniqueOrThrow({ where: { email } });
        const trips = (pending.trips as Raw[]).map((trip) => ({ ...parseTrip(trip), userId }));
        const flights = (pending.flights as Raw[]).map((flight) => ({ ...parseFlight(flight), userId }));
        await tx.trip.createMany({ data: trips });
        await tx.flight.createMany({ data: flights });
        return true;
    });
}
