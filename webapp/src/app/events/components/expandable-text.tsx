"use client";

import React, { useState, useRef, useEffect } from "react";

export function ExpandableText({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isTruncated, setIsTruncated] = useState(false);
  const textRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (textRef.current) {
      setIsTruncated(textRef.current.scrollHeight > textRef.current.clientHeight);
    }
  }, [text]);

  return (
    <div className="space-y-2">
      <p
        ref={textRef}
        className={`${className} ${!isExpanded ? "line-clamp-3 md:line-clamp-4" : ""}`}
      >
        {text}
      </p>
      {isTruncated && (
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-[10px] text-orange-500 hover:text-white uppercase tracking-widest font-mono underline underline-offset-4 cursor-pointer"
        >
          {isExpanded ? "See less" : "See whole"}
        </button>
      )}
    </div>
  );
}
