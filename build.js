const acorn = require('acorn');
const ts = require('typescript');
const fs = require('fs');
const path = require('node:path');


const user_def = 'fpelliccioni';
const repo_def = 'tao-js';

// curl -i https://api.github.com/repos/fpelliccioni/tao-js/contents/algorithms/

var catalog = {};

function algorithm_name(filename) {
    return filename.split('.').slice(0, -1).join('.');
}

function function_content(code, start, end) {
    return code.substring(start, end);
}

function function_extras_rename(code, old_name, new_name) {
    return code.replace(old_name, new_name);
}

function function_params_list(code, node) {
    var params = [];
    for(var k in node.params) {
        // console.log(k, node.params[k].name);
        params.push(node.params[k].name)
    }
    return params.join(", ");
}

function function_make_debuggable(code, node) {
    // return code.replace(old_name, new_name);

    const func_code = function_content(code, node.start, node.end);
    // console.log(code);
    // console.log(node);
    const params = function_params_list(code, node);
    // console.log(params);

    const old_name = node.id.name;
    const new_name = `__debug_${old_name}`;
    const ren_code = function_extras_rename(func_code, old_name, new_name);

    const new_func_code = `function ${old_name}(${params}) {
    var _f_ = start_f('${old_name}', ${params});
    var res = ${new_name}(${params});
    end_f(_f_);
    return res;
}`;

    return ren_code + '\n\n' + new_func_code;
}

function path_to_catalog(path, name) {
    path = path.replace(`/${name}`, '');
    return path.replace('algorithms/', '');
}

function html_url(path) {
    return 'https://github.com/fpelliccioni/tao-js/blob/master/' + path;
}

function process_file(path, filename) {

    console.log(`process_file: path: ${path} filename: ${filename}`);

    var file_content_main = '';
    var file_content_debug = '';
    var file_content_extra = '';


    const algo_name = algorithm_name(filename)
    const source = fs.readFileSync(path, 'utf8');
    let code = source;
    if (filename.endsWith('.ts')) {
        const result = ts.transpileModule(source, {
            fileName: filename,
            compilerOptions: { target: ts.ScriptTarget.ES2020 },
            reportDiagnostics: true,
        });
        const errors = result.diagnostics.filter(diagnostic =>
            diagnostic.category === ts.DiagnosticCategory.Error
        );
        if (errors.length) {
            throw new Error(ts.formatDiagnosticsWithColorAndContext(errors, {
                getCurrentDirectory: () => process.cwd(),
                getCanonicalFileName: name => name,
                getNewLine: () => '\n',
            }));
        }
        code = result.outputText;
        const parsed = ts.createSourceFile(filename, source, ts.ScriptTarget.ES2020, true);
        const declarations = parsed.statements.filter(node =>
            ts.isFunctionDeclaration(node) && node.name?.text === algo_name
        );
        const definition = declarations.find(node => node.body);
        const usage = parsed.statements.find(node =>
            ts.isFunctionDeclaration(node) &&
            (node.name?.text === `__${algo_name}_usage` || node.name?.text === 'usage')
        );
        if (definition && usage?.body) {
            const example = source.slice(usage.body.getStart(parsed) + 1, usage.body.end - 1)
                .replace(/^ {4}/gm, '').trim();
            const entry = [declarations.map(node => node.getText(parsed)).join('\n'), example];
            file_content_extra += `function __${algo_name}_typescript() { return ${JSON.stringify(entry)}; }\n\n`;
            const descriptions = ['es', 'en'].map(language =>
                source.match(new RegExp(`^// Doc \\(${language}\\): (.+)$`, 'm'))?.[1]
            );
            if (descriptions.every(Boolean)) {
                const overloads = declarations.filter(node => !node.body);
                const signature = overloads.length
                    ? overloads.map(node => node.getText(parsed)).join('\n')
                    : source.slice(definition.getStart(parsed), definition.body.getStart(parsed)).trim();
                file_content_extra += `function __${algo_name}_documentation() { return ${JSON.stringify([...descriptions, signature])}; }\n\n`;
            }
            const references = Array.from(source.matchAll(/^\/\/ Reference: (.+)$/gm), match => match[1]);
            if (references.length) {
                file_content_extra += `function __${algo_name}_references() { return ${JSON.stringify(references)}; }\n\n`;
            }
        }

    }

    var p = acorn.parse(code, { ecmaVersion: 2020 });
    // console.log(p);
    // console.log(p.body);

    for (var n in p.body) {
        // console.log(n, p.body[n]);
        const value = p.body[n];
        if (value.type == 'FunctionDeclaration') {
            // if (value.id.name == 'sort3') {
            //     console.log(value.id.name);
            //     console.log(value.start);
            //     console.log(value.end);
            //     console.log(function_content(code, value.start, value.end));
            // }
            const func_code = function_content(code, value.start, value.end);
            if (value.id.name == algo_name) {
                catalog[algo_name] = [path_to_catalog(path, filename), html_url(path)];
                file_content_main += func_code;
                file_content_main += '\n\n';
                file_content_debug += function_make_debuggable(code, value);
                file_content_debug += '\n\n';
            } else if ([`__${algo_name}_usage`, `__${algo_name}_attributes`, `__${algo_name}_inputs`].includes(value.id.name)) {
                file_content_extra += func_code + '\n\n';
            } else if (value.id.name == 'usage'|| value.id.name == 'attributes') {
                const new_name = `__${algo_name}_${value.id.name}`;
                const ren_code = function_extras_rename(func_code, value.id.name, new_name);
                file_content_extra += ren_code;
                file_content_extra += '\n\n';
            } else {
                console.log(`warning: ignoring function ${value.id.name} in ${path}`);
            }
        } else {
            console.log(value);
        }
    }
    return [file_content_main, file_content_debug, file_content_extra];
}

function process_dir(path) {

    var file_content_main = '';
    var file_content_debug = '';
    var file_content_extra = '';

    fs.readdirSync(path).forEach(function(f) {

        var file = path + '/' + f;
        var stat = fs.statSync(file);

        if (stat && stat.isDirectory()) {
            var res = process_dir(file);
        } else if (/\.(js|ts)$/.test(f) && !f.endsWith('.d.ts')) {
            var res = process_file(file, f);
        } else {
            return;
        }

        file_content_main  += res[0];
        file_content_debug += res[1];
        file_content_extra += res[2];
    });
    return [file_content_main, file_content_debug, file_content_extra];
}



function process_file_helpers(path, filename) {
    var file_content_debug = '';
    const algo_name = algorithm_name(filename)
    const code = fs.readFileSync(path, 'utf8');
    return code;
}

function process_dir_helpers(path) {

    var file_content_debug = '';

    fs.readdirSync(path).forEach(function(f) {

        var file = path + '/' + f;
        var stat = fs.statSync(file);

        if (stat && stat.isDirectory()) {
            var res = process_dir_helpers(file);
        } else {
            var res = process_file_helpers(file, f);
        }

        file_content_debug += res;
    });
    return file_content_debug;
}


function buildTypeDeclarations() {
    const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile);
    if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
    const project = ts.parseJsonConfigFileContent(config.config, ts.sys, process.cwd());
    const compiler = ts.createProgram(project.fileNames, {
        ...project.options,
        noEmit: false,
        declaration: true,
        emitDeclarationOnly: true,
    });
    const signatures = [];
    const emitted = compiler.emit(undefined, (filename, text) => {
        const name = path.basename(filename, '.d.ts');
        if (!Object.hasOwn(catalog, name)) return;
        const source = ts.createSourceFile(filename, text, ts.ScriptTarget.ES2020, true);
        for (const declaration of source.statements) {
            if (ts.isFunctionDeclaration(declaration) && declaration.name?.text === name) {
                signatures.push(declaration.getText(source));
            }
        }
    });
    if (emitted.emitSkipped) throw new Error('Could not generate lab type declarations.');
    return [fs.readFileSync('types/lab.d.ts', 'utf8'), ...signatures].join('\n');
}

async function main(user, repo) {
    fs.mkdir('./build/', { recursive: true }, (err) => {
        if (err) throw err;
    });

    var res = process_dir('algorithms');
    var res_helpers = process_dir_helpers('helpers');

    // console.log(catalog);
    var catalog_str = 'function __catalog() {\nreturn {'
    for (var ck in catalog) {
        catalog_str += `${ck}: [ '${catalog[ck][0]}', '${catalog[ck][1]}' ],\n`;
    }
    catalog_str += '};}\n\n';
    // console.log(catalog_str);


    const typeDeclarations = `function __lab_types_declarations() { return [${JSON.stringify(buildTypeDeclarations())}]; }\n\n`;

    fs.writeFile("./build/algorithms.js", res[0], function(err) {
        if(err) {
            return console.log(err);
        }
        console.log("./build/algorithms.js was saved!");
    });

    fs.writeFile("./build/algorithms_debug.js", res[1] + '\n\n' + res_helpers, function(err) {
        if(err) {
            return console.log(err);
        }
        console.log("./build/algorithms_debug.js was saved!");
    });

    fs.writeFile("./build/algorithms_extra.js", catalog_str + typeDeclarations + res[2], function(err) {
        if(err) {
            return console.log(err);
        }
        console.log("./build/algorithms_extra.js was saved!");
    });

}

(async () => {
    try {
        var text = await main(user_def, repo_def);
        // console.log(text);
    } catch (e) {
        console.error(e);
        process.exitCode = 1;
        process.exitCode = 1;
    }
})();

// ---------------------------------------------------------------
// Take from Github
// ---------------------------------------------------------------

// async function process_file(dir, k) {

//     var file_content_main = '';
//     var file_content_debug = '';
//     var file_content_extra = '';

//     console.log(k, dir[k]);

//     const filename = dir[k].name;
//     const algo_name = algorithm_name(filename)

//     const response = await fetch(dir[k].download_url);
//     const code = await response.text();
//     // console.log(code)

//     var p = acorn.parse(code);
//     // console.log(p);
//     // console.log(p.body);

//     for (var n in p.body) {
//         // console.log(n, p.body[n]);
//         const value = p.body[n];
//         if (value.type == 'FunctionDeclaration') {
//             // console.log(value.id.name);
//             // console.log(value.start);
//             // console.log(value.end);
//             // console.log(function_content(code, value.start, value.end));
//             const func_code = function_content(code, value.start, value.end);
//             if (value.id.name == algo_name) {
//                 catalog[algo_name] = [path_to_catalog(dir[k].path), dir[k].html_url];
//                 file_content_main += func_code;
//                 file_content_main += '\n\n';
//                 file_content_debug += function_make_debuggable(code, value);
//                 file_content_debug += '\n\n';
//             } else if (value.id.name == 'usage'|| value.id.name == 'attributes') {
//                 const new_name = `__${algo_name}_${value.id.name}`;
//                 const ren_code = function_extras_rename(func_code, value.id.name, new_name);
//                 file_content_extra += ren_code;
//                 file_content_extra += '\n\n';
//             } else {
//                 console.log(`warning: ignoring function ${value.id.name} in ${dir[k].download_url}`);
//             }
//         } else {
//             console.log(value);
//         }
//     }
//     return [file_content_main, file_content_debug, file_content_extra];
// }

// async function process_dir(user, repo, path) {
//     const response = await fetch(`https://api.github.com/repos/${user}/${repo}/contents/${path}`);
//     const dir = await response.json();
//     // console.log(JSON.stringify(myJson));

//     var file_content_main = '';
//     var file_content_debug = '';
//     var file_content_extra = '';

//     for(var k in dir) {
//         // console.log(k, dir[k]);
//         // console.log(dir[k].name);
//         // console.log(algorithm_name(dir[k].name));
//         // console.log(dir[k].download_url);
//         // console.log(dir[k].html_url);

//         if (dir[k].type == 'dir') {
//             var res = await process_dir(user, repo, dir[k].path);
//         } else {
//             var res = await process_file(dir, k);
//         }

//         file_content_main  += res[0];
//         file_content_debug += res[1];
//         file_content_extra += res[2];
//     }
//     return [file_content_main, file_content_debug, file_content_extra];
// }
