"use client";

import Link from "next/link";
import { Fragment, MouseEvent, ReactNode } from "react";
import { useRouter } from "next/navigation";

function isSafeHref(href: string) {
	return (
		(href.startsWith("/") && !href.startsWith("//")) ||
		/^https?:\/\//i.test(href) ||
		/^mailto:/i.test(href)
	);
}

function groupAwareHref(href: string, groupId: string, origin?: string) {
	if (!groupId) return href;
	if (/^\/bible(?:[?#]|$)/.test(href)) {
		return `/groups/${encodeURIComponent(groupId)}/bible${href.slice("/bible".length)}`;
	}
	if (origin) {
		try {
			const target = new URL(href, origin);
			if (target.origin === origin && target.pathname === "/bible") {
				return `/groups/${encodeURIComponent(groupId)}/bible${target.search}${target.hash}`;
			}
		} catch {
			return href;
		}
	}
	return href;
}

function renderInline(
	text: string,
	keyPrefix: string,
	groupId: string,
	onLinkClick: (
		sourceHref: string,
		renderedHref: string,
		event: MouseEvent<HTMLAnchorElement>,
	) => void,
): ReactNode[] {
	const tokens = text.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);

	return tokens.map((token, index) => {
		const key = `${keyPrefix}-${index}`;
		const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
		if (linkMatch && isSafeHref(linkMatch[2])) {
			const [, label, sourceHref] = linkMatch;
			const href = groupAwareHref(sourceHref, groupId);
			return href.startsWith("/") ? (
				<Link
					key={key}
					href={href}
					onClick={(event) => onLinkClick(sourceHref, href, event)}
				>
					{label}
				</Link>
			) : (
				<a
					key={key}
					href={href}
					target="_blank"
					rel="noopener noreferrer"
					onClick={(event) => onLinkClick(sourceHref, href, event)}
				>
					{label}
				</a>
			);
		}
		if (token.startsWith("**") && token.endsWith("**")) {
			return <strong key={key}>{token.slice(2, -2)}</strong>;
		}
		if (token.startsWith("*") && token.endsWith("*")) {
			return <em key={key}>{token.slice(1, -1)}</em>;
		}
		if (token.startsWith("`") && token.endsWith("`")) {
			return <code key={key}>{token.slice(1, -1)}</code>;
		}
		return token;
	});
}

export default function MarkdownContent({
	text,
	groupId = "",
}: {
	text: string;
	groupId?: string;
}) {
	const router = useRouter();

	function handleLinkClick(
		sourceHref: string,
		renderedHref: string,
		event: MouseEvent<HTMLAnchorElement>,
	) {
		const contextualHref = groupAwareHref(
			sourceHref,
			groupId,
			window.location.origin,
		);
		if (contextualHref !== renderedHref) {
			event.preventDefault();
			router.push(contextualHref);
		}
	}

	return (
		<>
			{text.split(/\n{2,}/).map((paragraph, index) => {
				const heading = paragraph.match(/^(#{1,3})\s+(.+)$/);
				const lines = (heading ? heading[2] : paragraph).split("\n");
				const content = lines.map((line, lineIndex) => (
					<Fragment key={`${index}-${lineIndex}`}>
						{renderInline(
							line,
							`${index}-${lineIndex}`,
							groupId,
							handleLinkClick,
						)}
						{lineIndex < lines.length - 1 && <br />}
					</Fragment>
				));

				if (heading?.[1].length === 1) return <h3 key={index}>{content}</h3>;
				if (heading?.[1].length === 2) return <h4 key={index}>{content}</h4>;
				if (heading) return <h5 key={index}>{content}</h5>;
				return <p key={index}>{content}</p>;
			})}
		</>
	);
}
