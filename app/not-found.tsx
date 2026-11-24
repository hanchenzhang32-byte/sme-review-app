import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1>Not found</h1>
      <p className="lead">That company is not in the test set.</p>
      <p><Link href="/companies">Back to companies</Link></p>
    </>
  );
}
