// Generates design-angular-kit.skill.md: the public API of this version of the library in one Markdown file, for AI coding tools.
//
// It runs after the build of the library. The names used in the templates (selectors, inputs, outputs, pipes) come from the .d.ts
// just built, where the Angular compiler has already resolved aliases and signals. The rest comes from the sources.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CssSelector, parseTemplate, SelectorMatcher, TmplAstRecursiveVisitor, tmplAstVisitAll } from '@angular/compiler';
import ts from 'typescript';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REPOSITORY = 'https://github.com/italia/design-angular-kit';
const MAX_EXAMPLE_LENGTH = 2000;
// Base classes that are not exported: their members are listed once, not in every component
const SHARED_BASES = { ItAbstractComponent: 'all components', ItAbstractFormComponent: 'form components' };
const SIGNAL = /^(InputSignal|InputSignalWithTransform|ModelSignal)$/;
// Public methods called by Angular, not by the applications
const FRAMEWORK_METHOD = /^(ng[A-Z]\w*|writeValue|registerOn\w+|setDisabledState)$/;

const read = path => readFileSync(join(ROOT, path), 'utf8').replace(/\r\n/g, '\n');
const oneLine = text => text.replace(/\s+/g, ' ').trim();
const code = text => '`' + oneLine(text) + '`';
const fence = (language, text) => '```' + language + '\n' + text.trim() + '\n```';
const LIBRARY = {
  sources: 'projects/design-angular-kit/src/public_api.ts',
  types: 'dist/design-angular-kit/types/design-angular-kit.d.ts',
};

function loadPublicApi(sources) {
  const library = join(ROOT, 'projects/design-angular-kit');
  const { config } = ts.readConfigFile(join(library, 'tsconfig.lib.json'), ts.sys.readFile);
  const { options } = ts.parseJsonConfigFileContent(config, ts.sys, library);
  const program = ts.createProgram([resolve(ROOT, sources)], options);
  const checker = program.getTypeChecker();
  const classes = new Map();
  for (const file of program.getSourceFiles().filter(f => !f.isDeclarationFile)) {
    ts.forEachChild(
      file,
      node => ts.isClassDeclaration(node) && node.name && classes.set(node.name.text, checker.getSymbolAtLocation(node.name))
    );
  }
  const exported = checker
    .getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(resolve(ROOT, sources))))
    .map(symbol => (symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return { checker, classes, exported };
}

/** What the Angular compiler declares for each class, e.g. `static ɵcmp: ɵɵComponentDeclaration<ItCardComponent, "it-card", …>` */
function loadDeclarations(types) {
  const value = node => {
    if (ts.isTypeLiteralNode(node)) return Object.fromEntries(node.members.map(member => [member.name.text, value(member.type)]));
    if (ts.isTupleTypeNode(node)) return node.elements.map(value);
    if (ts.isTypeQueryNode(node)) return node.exprName.getText().split('.').at(-1);
    if (ts.isLiteralTypeNode(node)) return node.literal.text ?? node.literal.kind === ts.SyntaxKind.TrueKeyword;
    return undefined; // `never`
  };
  const declarations = new Map();
  const file = ts.createSourceFile(types, readFileSync(resolve(ROOT, types), 'utf8'), ts.ScriptTarget.Latest, true);
  for (const node of file.statements.filter(ts.isClassDeclaration)) {
    const static_ = name => node.members.find(member => member.name?.getText() === name)?.type.typeArguments.map(value);
    const [, selector, , inputs = {}, outputs = {}] = static_('ɵcmp') ?? static_('ɵdir') ?? [];
    const [, pipe] = static_('ɵpipe') ?? [];
    const [, , , exports] = static_('ɵmod') ?? [];
    declarations.set(node.name.text, { selector, inputs, outputs, pipe, exports });
  }
  return declarations;
}

function render(api, declarations) {
  const { checker, classes, exported } = api;
  const version = JSON.parse(read('projects/design-angular-kit/package.json')).version;
  const angular = JSON.parse(read('projects/design-angular-kit/package.json')).peerDependencies['@angular/core'];
  const examples = loadExamples(declarations, version);
  const printer = ts.createPrinter({ removeComments: false });

  const typeText = type =>
    checker.typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseSingleQuotesForStringLiteralType);
  const parentName = symbol => symbol.valueDeclaration?.parent.name?.text;
  const declared = name => {
    if (!declarations.has(name)) throw new Error(`${name} is not in the built library. Run: npm run build:lib`);
    return declarations.get(name);
  };
  const findDecorator = (symbol, name) =>
    symbol.declarations
      .flatMap(node => (ts.canHaveDecorators(node) && ts.getDecorators(node)) || [])
      .find(({ expression }) => ts.isCallExpression(expression) && expression.expression.getText() === name);

  /** " — description", from the JSDoc */
  const about = symbol => {
    const deprecated = symbol.getJsDocTags(checker).find(tag => tag.name === 'deprecated');
    return [
      deprecated && `**Deprecated.** ${ts.displayPartsToString(deprecated.text)}`,
      ts.displayPartsToString(symbol.getDocumentationComment(checker)),
    ]
      .filter(Boolean)
      .map(text => ` — ${oneLine(text)}`)
      .join('');
  };

  /** Type as written in the sources, or the inferred one. For a signal, the type of its value. */
  const propertyType = (symbol, isInput) => {
    const type = checker.getTypeOfSymbol(symbol);
    if (SIGNAL.test(type.symbol?.name)) {
      const bound = typeText(checker.getTypeArguments(type)[0]);
      return isInput ? bound : `OutputEmitterRef<${bound}>`;
    }
    const setter = symbol.declarations.find(ts.isSetAccessor);
    const annotation = setter ? setter.parameters[0].type : symbol.valueDeclaration.type;
    return annotation?.getText() ?? typeText(type);
  };

  const defaultValue = symbol => {
    const { initializer } = symbol.valueDeclaration;
    const node = SIGNAL.test(checker.getTypeOfSymbol(symbol).symbol?.name) ? initializer?.arguments?.[0] : initializer;
    const text = node?.getText() ?? '';
    return /^(undefined)?$|this\.|=>/.test(text) ? '' : text;
  };

  const methods = (type, className) =>
    type
      .getProperties()
      .filter(symbol => symbol.flags & ts.SymbolFlags.Method && !FRAMEWORK_METHOD.test(symbol.name))
      .filter(symbol => !(ts.getCombinedModifierFlags(symbol.valueDeclaration) & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected)))
      .filter(symbol => parentName(symbol) === className || !(parentName(symbol) in SHARED_BASES))
      .filter(symbol => about(symbol)) // many of the others are public only for the templates
      .map(symbol => {
        const [signature] = checker.getTypeOfSymbol(symbol).getCallSignatures();
        return `- ${code(symbol.name + checker.signatureToString(signature, undefined, ts.TypeFormatFlags.NoTruncation))}${about(symbol)}`;
      });

  /**
   * Inputs or outputs of a class, inherited ones included: name in the class -> what the compiler declares.
   * Those of base classes of other packages and of `hostDirectives` are left out: the library has none.
   */
  const declaredBindings = (type, kind) =>
    Object.assign(
      {},
      ...(type.getBaseTypes() ?? []).map(base => declaredBindings(base, kind)),
      declarations.get(type.symbol?.name)?.[kind]
    );

  /** Inputs or outputs of a component or directive, with the names to be used in the templates */
  const bindings = (type, kind) => {
    const isInput = kind === 'inputs';
    const items = declaredBindings(type, kind);
    return type
      .getProperties()
      .filter(symbol => Object.hasOwn(items, symbol.name))
      .filter(symbol => parentName(symbol) === type.symbol.name || !(parentName(symbol) in SHARED_BASES))
      .map(symbol => {
        const { alias, required } = isInput ? items[symbol.name] : { alias: items[symbol.name] };
        const initial = isInput && !required && defaultValue(symbol);
        return `- ${code(alias)}${required ? ' (required)' : ''}: ${code(propertyType(symbol, isInput))}${initial ? `, default ${code(initial)}` : ''}${about(symbol)}`;
      });
  };

  const list = (title, lines) => (lines.length ? [`${title}:\n\n${lines.join('\n')}`] : []);
  const classMembers = symbol => {
    const type = checker.getDeclaredTypeOfSymbol(symbol);
    return [
      ...list('Inputs', bindings(type, 'inputs')),
      ...list('Outputs', bindings(type, 'outputs')),
      ...list('Methods', methods(type, symbol.name)),
    ];
  };
  const inheritsFrom = (symbol, base) => {
    const [parent] = checker.getBaseTypes(checker.getDeclaredTypeOfSymbol(symbol));
    return !!parent && (parent.symbol.name === base || inheritsFrom(parent.symbol, base));
  };

  const kinds = { Component: [], Directive: [], Injectable: [], Pipe: [], NgModule: [], class: [], type: [], function: [], constant: [] };
  for (const symbol of exported) {
    const declaration = symbol.declarations[0];
    const decorator = Object.keys(kinds).find(name => findDecorator(symbol, name));
    if (decorator) kinds[decorator].push(symbol);
    else if (ts.isClassDeclaration(declaration)) kinds.class.push(symbol);
    else if (ts.isFunctionDeclaration(declaration)) kinds.function.push(symbol);
    else if (ts.isVariableDeclaration(declaration)) kinds.constant.push(symbol);
    else kinds.type.push(symbol);
  }

  const component = symbol => {
    const { selector } = declared(symbol.name);
    const shared = Object.keys(SHARED_BASES).findLast(base => inheritsFrom(symbol, base));
    return [
      `### ${symbol.name}`,
      `${selector ? `Selector: ${code(selector)}` : 'Base class, without selector'}${shared ? `. It also has the [members of ${SHARED_BASES[shared]}](#members-of-${SHARED_BASES[shared].replace(' ', '-')}).` : ''}`,
      about(symbol).slice(3),
      ...classMembers(symbol),
      ...examples(symbol.name),
    ];
  };

  const declarationText = symbol => {
    const type = checker.getDeclaredTypeOfSymbol(symbol);
    const [node] = symbol.declarations;
    // e.g. IconName is computed from an array: list the values, sorted because the order of the type checker can change
    if (ts.isTypeAliasDeclaration(node) && !ts.isUnionTypeNode(node.type) && type.isUnion() && type.types.every(t => t.isStringLiteral())) {
      return `type ${symbol.name} = ${type.types
        .map(t => `'${t.value}'`)
        .sort()
        .join(' | ')};`;
    }
    return printer.printNode(ts.EmitHint.Unspecified, node, node.getSourceFile()).replace(/^export /, '');
  };

  return [
    [
      '---',
      'name: design-angular-kit',
      `description: Public API of design-angular-kit ${version}, the Angular ${angular} components for Bootstrap Italia. Use it when writing or changing templates and components that import from design-angular-kit or use it-* elements.`,
      '---',
    ].join('\n'),
    `# Design Angular Kit ${version}`,
    '<!-- Generated by scripts/generate-skill.mjs: do not edit -->',
    [
      `- This file describes version ${version} only. Before you use it, check the version in \`node_modules/design-angular-kit/package.json\`.`,
      '- Import everything from `design-angular-kit`. A class, input or output that is not listed here is not part of the public API: do not guess names.',
      '- Inputs and outputs are listed with the name to use in templates. Of the methods, only those with a description are listed.',
      '- All components, directives and pipes are standalone. The modules group those that are used together.',
      '- The examples are templates of the documentation app: the names in the bindings, e.g. `[source]="source"`, belong to its components.',
      `- Documentation with live examples: https://italia.github.io/design-angular-kit`,
    ].join('\n'),
    section(read('README.EN.md'), 'Configuration').replace(/\]\(\/?(?=projects\/)/g, `](${REPOSITORY}/blob/v${version}/`),
    '## Components',
    ...Object.entries(SHARED_BASES)
      .filter(([name]) => classes.has(name))
      .flatMap(([name, label]) => [
        `### Members of ${label}`,
        ...(name === 'ItAbstractFormComponent'
          ? [
              `In addition to the members of ${SHARED_BASES.ItAbstractComponent}. They implement \`ControlValueAccessor\`: use them with \`formControl\`, \`formControlName\` or \`ngModel\`.`,
            ]
          : []),
        ...classMembers(classes.get(name)),
      ]),
    ...kinds.Component.flatMap(component),
    '## Directives',
    ...kinds.Directive.flatMap(component),
    '## Services',
    ...kinds.Injectable.flatMap(symbol => [
      `### ${symbol.name}`,
      about(symbol).slice(3),
      ...list('Methods', methods(checker.getDeclaredTypeOfSymbol(symbol), symbol.name)),
    ]),
    '## Pipes',
    kinds.Pipe.map(symbol => {
      const [transform] = checker.getTypeOfSymbol(checker.getDeclaredTypeOfSymbol(symbol).getProperty('transform')).getCallSignatures();
      return `- ${code(declared(symbol.name).pipe)} (${code(symbol.name)}): ${code('transform' + checker.signatureToString(transform))}${about(symbol)}`;
    }).join('\n'),
    '## Modules',
    kinds.NgModule.map(({ name }) => `- ${code(name)}: ${declared(name).exports?.map(code).join(', ') ?? 'no exports'}`).join('\n'),
    '## Validators and utilities',
    ...kinds.class.flatMap(symbol => [
      `### ${symbol.name}`,
      about(symbol).slice(3),
      checker
        .getPropertiesOfType(checker.getTypeOfSymbol(symbol))
        .filter(member => member.name !== 'prototype' && !(ts.getCombinedModifierFlags(member.valueDeclaration) & ts.ModifierFlags.Private))
        .map(member => {
          const type = checker.getTypeOfSymbol(member);
          const [signature] = member.flags & ts.SymbolFlags.Method ? type.getCallSignatures() : [];
          return `- ${code(`${symbol.name}.${member.name}${signature ? checker.signatureToString(signature, undefined, ts.TypeFormatFlags.NoTruncation) : `: ${typeText(type)}`}`)}${about(member)}`;
        })
        .join('\n'),
    ]),
    '### Functions and constants',
    [...kinds.function, ...kinds.constant]
      .map(symbol => {
        const type = checker.getTypeOfSymbol(symbol);
        const [signature] = symbol.flags & ts.SymbolFlags.Function ? type.getCallSignatures() : [];
        const text = signature ? checker.signatureToString(signature, undefined, ts.TypeFormatFlags.NoTruncation) : `: ${typeText(type)}`;
        return `- ${code(symbol.name + (text.length > 200 ? `${text.slice(0, 80)}…` : text))}${about(symbol)}`;
      })
      .join('\n'),
    '## Types',
    fence('typescript', kinds.type.map(declarationText).join('\n\n')),
    changes(version),
  ]
    .filter(Boolean)
    .join('\n\n')
    .concat('\n');
}

/** Content of a second level section of a Markdown file, title included */
function section(markdown, title) {
  const [, text] = markdown.match(new RegExp(`^(## ${title}\\n[^]*?)(?=^## |(?![^]))`, 'm')) ?? [];
  if (!text) throw new Error(`Section "${title}" not found`);
  return text.trim();
}

/** The CHANGELOG entries of the current major version, without the links to the commits */
function changes(version) {
  const [major] = version.split('.');
  const entries = read('CHANGELOG.md')
    .split(/^(?=#{1,2} \[?\d+\.\d+\.\d+)/m)
    .filter(entry => entry.match(/^#+ \[?(\d+)\./)?.[1] === major)
    .map(entry =>
      entry
        .replace(/^#+ \[?([\d.]+\S*?)\]?(\([^)]*\/compare\/[^)]*\))? /, '### $1 ')
        .replace(/^### (?!\d)/gm, '#### ')
        .replace(/ \(\[[0-9a-f]{7,}\]\([^)]*\)\)/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
    );
  return entries.length ? [`## Changes in version ${major}`, ...entries].join('\n\n') : '';
}

/** Templates of the documentation app. For each component, the shortest one that uses it: of its own page, if there is any. */
function loadExamples(declarations, version) {
  const app = join(ROOT, 'src/app');
  const files = readdirSync(app, { recursive: true }).map(path => path.replaceAll('\\', '/'));
  const pages = new Map(); // component -> folder of its page
  for (const path of files.filter(path => path.endsWith('-index.component.ts'))) {
    for (const [, name] of read(`src/app/${path}`).matchAll(/'(It\w+)'/g)) pages.set(name, path.split('/')[0]);
  }

  const matcher = new SelectorMatcher();
  for (const [name, { selector }] of declarations) if (selector) matcher.addSelectables(CssSelector.parse(selector), name);
  const templates = files
    .filter(path => path.endsWith('.component.html') && !/-(index|examples)\.component\.html$/.test(path))
    .map(path => {
      const html = read(`src/app/${path}`).trim();
      const used = new Set();
      const collect = (name, attributes) => {
        const selector = new CssSelector();
        selector.setElement(name);
        for (const attribute of attributes) selector.addAttribute(attribute.name, attribute.value?.toString() ?? '');
        matcher.match(selector, (_, component) => used.add(component));
      };
      class Visitor extends TmplAstRecursiveVisitor {
        visitElement(element) {
          collect(element.name, [
            ...element.attributes,
            ...element.inputs.map(({ name }) => ({ name })),
            ...element.outputs.map(({ name }) => ({ name })),
          ]);
          super.visitElement(element);
        }
      }
      tmplAstVisitAll(new Visitor(), parseTemplate(html, path).nodes);
      return { path, html, used };
    })
    .sort((a, b) => a.html.length - b.html.length || a.path.localeCompare(b.path, 'en'));

  const shown = new Map(); // example -> component it was shown for
  return name => {
    const candidates = templates.filter(({ used }) => used.has(name));
    const example = candidates.find(({ path }) => path.split('/')[0] === pages.get(name)) ?? candidates[0];
    if (!example) return [];
    if (example.html.length > MAX_EXAMPLE_LENGTH) return [`Example: ${REPOSITORY}/blob/v${version}/src/app/${example.path}`];
    if (shown.has(example)) return [`Example: see \`${shown.get(example)}\`.`];
    shown.set(example, name);
    return [`Example:\n\n${fence('html', example.html)}`];
  };
}

export function generateSkill({ sources, types } = LIBRARY) {
  return render(loadPublicApi(sources), loadDeclarations(types));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [output = join(ROOT, 'dist/design-angular-kit/design-angular-kit.skill.md')] = process.argv.slice(2);
  mkdirSync(dirname(resolve(output)), { recursive: true });
  writeFileSync(output, generateSkill());
  console.info(`${basename(output)} generated`);
}
