import type { Metadata } from "next";
import { Container } from "@/components/common/container";
import { Eyebrow } from "@/components/common/misc";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <Container className="max-w-3xl py-14">
      <Eyebrow>About</Eyebrow>
      <h1 className="mt-3 font-display text-3xl font-bold">
        One connected platform for construction supply and logistics
      </h1>
      <div className="mt-6 space-y-4 text-muted-foreground">
        <p>
          BuildHaul connects construction-material buyers, suppliers, dealers, transport providers,
          fleet owners, drivers and dispatchers across Nepal. The aim is to make purchasing and
          transporting construction materials more transparent, measurable and manageable.
        </p>
        <p>
          The platform&rsquo;s differentiating capability is comparing delivery options using real
          geography, vehicle specifications, cargo requirements, operating costs and changing road
          conditions — so decisions are made with evidence, not guesswork.
        </p>
        <p>
          Road data in Nepal is incomplete, so the platform is explicit about what it knows and what
          it does not. When a value is missing it is shown as unknown; when a report is old its age
          is shown; and a route that needs manual review explains why. A missing value is never
          presented as a passed check.
        </p>
      </div>
      <p className="mt-8 rounded-lg border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
        This is a development preview running on sample data for the Kathmandu valley. It is not
        production data and does not show live vehicle positions.
      </p>
    </Container>
  );
}
