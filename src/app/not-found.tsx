import Link from "next/link";
import { Sprout } from "lucide-react";
export default function NotFound() {
  return (
    <div className="not-found">
      <Sprout size={43} />
      <p className="eyebrow">A LITTLE OFF THE GARDEN PATH</p>
      <h1>
        Nothing growing
        <br />
        <em>here just yet.</em>
      </h1>
      <p className="muted">Let’s find your way back to something green.</p>
      <Link className="button" href="/shop">
        Back to the garden
      </Link>
    </div>
  );
}
