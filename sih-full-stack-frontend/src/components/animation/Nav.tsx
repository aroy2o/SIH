import { Link } from "react-router-dom";

export default function Nav() {
  return (
    <nav className="absolute top-0 w-full z-20 px-8 py-5 flex justify-between items-center backdrop-blur-md bg-black/20 border-b border-white/10">
      <h1 className="text-2xl font-bold tracking-wider text-white">
        <span className="text-blue-400">AXIS</span> Rail
      </h1>
      <div className="flex gap-6 text-gray-200">
        <Link className="hover:text-blue-400 duration-300" to="/">Home</Link>
        <Link className="hover:text-blue-400 duration-300" to="/dashboard">Dashboard</Link>
        <Link className="hover:text-blue-400 duration-300" to="/about">About</Link>
      </div>
    </nav>
  );
}
