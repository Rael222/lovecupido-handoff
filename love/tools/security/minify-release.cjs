const fs = require('node:fs/promises');
const { minify } = require('terser');

async function main() {
  for (const filename of process.argv.slice(2)) {
    const source = await fs.readFile(filename, 'utf8');
    const { code } = await minify(source, {
      compress: false,
      mangle: { toplevel: false, safari10: true },
      sourceMap: false,
      format: {
        comments: 'some',
        preamble: '/*! © Love Cupido. Direitos Autorais, Lei 9.610/1998. Software, Lei 9.609/1998. */',
      },
    });
    await fs.writeFile(filename, code + '\n');
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
