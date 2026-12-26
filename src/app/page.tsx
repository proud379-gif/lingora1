import { getCurrentUser } from "@/lib/auth/session";
import { LandingView } from "@/components/landing/LandingView";

export default async function LandingPage() {
  const user = await getCurrentUser();
  return <LandingView isSignedIn={Boolean(user)} />;
}
