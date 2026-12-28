# Say which types a file works with, so a mistake is found before it runs

Whenever a file that begins with // @ts-check is changed, or one is to be checked too.

There is no TypeScript to build. A file that begins with `// @ts-check` is checked by `npm run types` from what its comments say of each function (`@param`, `@returns`) and the shapes in `types.d.ts` (`Mench.Entity`, `Mench.Chain`, `Mench.Query`).
To bring a file in, add the line, run it, and say what it asks for. A line the checker is wrong about is marked `// @ts-expect-error` with the reason.

#SayTheTypesOfAFile @Skills @MENCH

Each entity named here has a text of its own at https://mench.com/@Handle.md, and each intent at https://mench.com/Hashtag.md.
