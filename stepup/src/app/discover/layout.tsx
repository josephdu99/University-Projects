import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { ROLE_HOME } from "@/lib/roles";
import { AppChrome, DANCER_NAV } from "@/components/shell/AppChrome";
import { FunnelHeader, FunnelPage } from "@/components/first-class/FunnelChrome";

/**
 * Discover is a dancer's home, and also where the matcher's "Browse every
 * class" goes. Visitors who haven't signed up can browse it too; booking
 * then goes through the class's own checkout. Studios and teachers have
 * their own home.
 */
export default async function DiscoverLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    return (
      <FunnelPage>
        <FunnelHeader home={null} homeLabel={null} width={1120} compact />
        {children}
      </FunnelPage>
    );
  }
  if (user.role !== "STUDENT") redirect(ROLE_HOME[user.role]);
  return (
    <AppChrome items={DANCER_NAV} user={{ name: user.name ?? "You", mark: user.avatarMark, color: user.avatarColor }}>
      {children}
    </AppChrome>
  );
}
