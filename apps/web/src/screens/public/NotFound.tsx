import { Link } from "react-router";
import { homeFor, useAuth } from "../../auth/AuthProvider";
import { Card } from "../../components/Card";
import { LockIcon, MapIcon } from "../../components/icons";

const COPY = {
  notFound: { text: "We couldn't find that page.", Icon: MapIcon },
  claimNotFound: { text: "We couldn't find that claim.", Icon: MapIcon },
  noAccess: { text: "You don't have access to this page.", Icon: LockIcon },
};

/** S11: calm and helpful, with a way home. */
export function NotFound({ variant = "notFound" }: { variant?: keyof typeof COPY }) {
  const { state } = useAuth();
  const home = state.status === "signedIn" ? homeFor(state.user.role) : "/";
  const { text, Icon } = COPY[variant];
  return (
    <div className="mx-auto flex max-w-lg px-4 py-16">
      <Card className="flex w-full flex-col items-center gap-5 p-8 text-center">
        <Icon size={36} className="text-muted" />
        <h1 className="text-2xl font-semibold">{text}</h1>
        <Link
          to={home}
          className="inline-flex h-12 items-center justify-center rounded-control bg-action px-5 font-semibold text-surface hover:bg-action-hover"
        >
          Go to my home page
        </Link>
      </Card>
    </div>
  );
}
