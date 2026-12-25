import { Link } from 'react-router';
export default function Home() {
  return (
    <section className="py-16">
      <h1 className="max-w-xl text-4xl font-bold">Practise Linux commands without risking a real system</h1>
      <p className="mt-4 max-w-lg">Type commands into a simulated terminal and watch its virtual files change. Nothing runs on your computer.</p>
      <Link to="/terminal" className="mt-8 inline-block border border-ink bg-surface px-5 py-3">Open the terminal</Link>
    </section>
  );
}
