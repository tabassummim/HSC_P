# AI drafting prompt (copy into Claude for each new topic)

Replace the parts in [brackets]. Attach the relevant textbook pages if you can.

---

You are writing one topic page for a free Bangla website that teaches HSC (Bangladesh) Physics with deep understanding and easy explanations.

Topic: [যেমন: নিউটনের তৃতীয় সূত্র]
Chapter: [যেমন: পদার্থবিজ্ঞান ১ম পত্র, অধ্যায় ৪ — নিউটনিয়ান বলবিদ্যা]
Syllabus points this page must cover: [বোর্ড সিলেবাস থেকে তালিকা]

Rules:
1. Follow `templates/topic-template.md` exactly (same headings, same order, same Markdown features).
2. Language: simple Bangla; give the English term in brackets the first time a term appears.
3. Order matters: start from a real Bangladeshi life situation → intuition with visuals → only then terms and definitions → equations and full derivation → 3 more real-life stories explained with the same idea.
4. Every derivation step gets a `<p class="step-why">কেন? ...</p>` line.
5. Write everything in your own words. Do not copy sentences or figures from any textbook.
6. Mark every place a visual is needed with: `<!-- VISUAL: what it must show -->` (simple diagrams are fine; clarity over beauty). Suggest an interactive sim if one would help, and describe its sliders and what it shows.
7. Include one worked numerical example with realistic numbers and a sanity check.
8. "সাধারণ ভুল": the real misconceptions HSC students have about this topic (at least 4).
9. "সংযোগ": prerequisite topics, next topics, links to other chapters.
10. Physics must match the HSC syllabus level — no wrong simplifications. If a simplification is used, say where it stops being true.

Output: one Markdown file, ready to save.
