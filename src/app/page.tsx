import Link from 'next/link';

export default function HomePage() {
  return (
    <section className="card">
      <h1>EcoTrash</h1>
      <p>
        Request waste collection, track recycling, and manage service areas from one place.
      </p>
      <div className="actions">
        <Link className="button" href="/sign-in">
          Sign in
        </Link>
        <Link className="button secondary" href="/sign-up">
          Create an account
        </Link>
      </div>
    </section>
  );
}
