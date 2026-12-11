import Link from "next/link";

export default function NotFound() {
  return <main className="grid min-h-screen place-items-center bg-[#17332d] px-5 text-center text-white"><div><p className="text-[#f2b89f]">404</p><h1 className="mt-3 text-5xl font-semibold">This path is not in the story yet.</h1><Link href="/" className="mt-8 inline-block rounded-full bg-[#e66c45] px-6 py-4 font-semibold">Return home</Link></div></main>;
}
