"use client";

import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const hero = "https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=1400&q=82";

const items = [
	{
		id: 1,
		title: "Hands in the soil",
		category: "Environment",
		src: hero,
		height: 520,
	},
	{
		id: 2,
		title: "Reading circle",
		category: "Education",
		src: "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=82",
		height: 620,
	},
	{
		id: 3,
		title: "Community table",
		category: "Community",
		src: "https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?auto=format&fit=crop&w=1200&q=82",
		height: 430,
	},
	{
		id: 4,
		title: "Coastal morning",
		category: "Environment",
		src: "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1200&q=82",
		height: 560,
	},
	{
		id: 5,
		title: "Together in learning",
		category: "Education",
		src: "https://images.unsplash.com/photo-1497486751825-1233686d5d80?auto=format&fit=crop&w=1200&q=82",
		height: 480,
	},
];

export function GalleryGrid() {
	const [filter, setFilter] = useState("All");
	const filtered = items.filter(
		(item) => filter === "All" || item.category === filter
	);

	return (
		<>
			<div
				className="mb-10 flex flex-wrap gap-2"
				role="group"
				aria-label="Filter gallery"
			>
				{["All", "Environment", "Education", "Community"].map((category) => (
					<button
						key={category}
						type="button"
						onClick={() => setFilter(category)}
						className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${
							filter === category
								? "bg-[#17332d] text-white"
								: "border border-[var(--line)] bg-white text-[#66766f] hover:border-[#17332d]"
						}`}
					>
						{category}
					</button>
				))}
			</div>
			<motion.div
				layout
				className="columns-1 gap-5 md:columns-2 lg:columns-3"
			>
				<AnimatePresence mode="popLayout">
					{filtered.map((item) => (
						<motion.button
							layout
							key={item.id}
							initial={{ opacity: 0, y: 16 }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0, scale: 0.96 }}
							type="button"
							className="group mb-5 block w-full break-inside-avoid overflow-hidden rounded-[24px] text-left"
						>
							<div
								className="relative w-full"
								style={{ height: item.height }}
							>
								<Image
									src={item.src}
									alt={item.title}
									fill
									sizes="(max-width: 768px) 100vw, 33vw"
									className="object-cover transition duration-700 group-hover:scale-[1.04]"
								/>
								<div className="absolute inset-0 flex items-end bg-gradient-to-t from-[#17332d]/85 to-transparent p-6 text-white opacity-0 transition duration-300 group-hover:opacity-100">
									<div>
										<span className="text-xs uppercase tracking-widest text-[#f2b89f]">
											{item.category}
										</span>
										<h3 className="mt-2 text-xl font-semibold">
											{item.title}
										</h3>
									</div>
								</div>
							</div>
						</motion.button>
					))}
				</AnimatePresence>
			</motion.div>
		</>
	);
}
