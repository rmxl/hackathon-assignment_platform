const { ipcMain } = require('electron');
const { exec } = require('child_process');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');

// Setup IPC handlers for code compilation and execution
function setupCodeExecutionHandlers() {
    
    // Handle code execution
    ipcMain.on('run-code', async (event, data) => {
        const { code, language } = data;
        
        try {
            const result = await executeCode(code, language);
            event.reply('code-output', { output: result });
        } catch (error) {
            event.reply('code-output', { error: error.message });
        }
    });
    
    // Handle terminal commands
    ipcMain.on('run-terminal-command', async (event, data) => {
        const { command, type } = data;
        
        try {
            const result = await executeShellCommand(command);
            event.reply('terminal-output', { output: result });
        } catch (error) {
            event.reply('terminal-output', { error: error.message });
        }
    });
}

// Execute shell command for terminal
async function executeShellCommand(command) {
    return new Promise((resolve, reject) => {
        exec(command, { 
            timeout: 30000,  // 30 second timeout
            maxBuffer: 1024 * 1024,  // 1MB buffer
            shell: true
        }, (error, stdout, stderr) => {
            if (error) {
                if (error.killed) {
                    reject(new Error('Command timed out (30 seconds limit)'));
                } else if (stderr) {
                    reject(new Error(stderr));
                } else {
                    reject(new Error(error.message));
                }
                return;
            }
            
            if (stderr && !stdout) {
                // Some commands write to stderr but aren't errors
                resolve(stderr);
                return;
            }
            
            resolve(stdout || 'Command executed successfully (no output)');
        });
    });
}

// Execute code based on language
async function executeCode(code, language) {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'vibecheck-'));
    
    try {
        switch (language) {
            case 'cpp':
                return await executeCpp(code, tempDir);
            case 'python':
                return await executePython(code, tempDir);
            case 'java':
                return await executeJava(code, tempDir);
            case 'javascript':
                return await executeJavaScript(code, tempDir);
            default:
                throw new Error('Unsupported language');
        }
    } finally {
        // Cleanup temp files
        await cleanupTempDir(tempDir);
    }
}

// C++ Compilation and Execution
async function executeCpp(code, tempDir) {
    const sourceFile = path.join(tempDir, 'main.cpp');
    const outputFile = path.join(tempDir, 'main.out');
    
    // Write source code to file
    await fs.writeFile(sourceFile, code);
    
    // Check available compilers
    const compilers = ['clang++', 'g++', 'gcc'];
    let compiled = false;
    let lastError = null;

    for (const compiler of compilers) {
        try {
            // Check if compiler exists
            await execPromise(`${compiler} --version`);
            // Attempt compilation
            await execPromise(`${compiler} "${sourceFile}" -o "${outputFile}" -std=c++17`);
            compiled = true;
            break;
        } catch (err) {
            lastError = err;
            continue;
        }
    }

    if (!compiled) {
         // Fallback: try compiling without -std=c++17 if that was the issue, or provide specific error
         throw new Error(`C++ compilation failed. Ensure clang++, g++, or gcc is installed. Details: ${lastError ? lastError.message : 'No compiler found'}`);
    }
    
    // Execute with proper path handling
    const execCommand = process.platform === 'win32' ? `"${outputFile}"` : `${outputFile}`;
    const output = await execPromise(execCommand, { timeout: 5000 });
    return output;
}

// Python Execution
async function executePython(code, tempDir) {
    const sourceFile = path.join(tempDir, 'main.py');
    
    // Write source code to file
    await fs.writeFile(sourceFile, code);
    
    // Execute
    const output = await execPromise(`python3 "${sourceFile}"`, { timeout: 5000 });
    return output;
}

// Java Compilation and Execution
async function executeJava(code, tempDir) {
    // Extract class name from code
    const classNameMatch = code.match(/public\s+class\s+(\w+)/);
    const className = classNameMatch ? classNameMatch[1] : 'Main';
    
    const sourceFile = path.join(tempDir, `${className}.java`);
    
    // Write source code to file
    await fs.writeFile(sourceFile, code);
    
    // Compile
    await execPromise(`javac "${sourceFile}"`, { cwd: tempDir });
    
    // Execute
    const output = await execPromise(`java ${className}`, { 
        cwd: tempDir,
        timeout: 5000 
    });
    return output;
}

// JavaScript Execution (Node.js)
async function executeJavaScript(code, tempDir) {
    const sourceFile = path.join(tempDir, 'main.js');
    
    // Write source code to file
    await fs.writeFile(sourceFile, code);
    
    // Execute
    const output = await execPromise(`node "${sourceFile}"`, { timeout: 5000 });
    return output;
}

// Promise wrapper for exec
function execPromise(command, options = {}) {
    return new Promise((resolve, reject) => {
        exec(command, options, (error, stdout, stderr) => {
            if (error) {
                // Check if it's a timeout
                if (error.killed) {
                    reject(new Error('Execution timed out (5 seconds limit)'));
                } else {
                    reject(new Error(stderr || error.message));
                }
                return;
            }
            
            if (stderr && !stdout) {
                reject(new Error(stderr));
                return;
            }
            
            resolve(stdout || 'Program executed successfully (no output)');
        });
    });
}

// Cleanup temporary directory
async function cleanupTempDir(tempDir) {
    try {
        const files = await fs.readdir(tempDir);
        await Promise.all(
            files.map(file => fs.unlink(path.join(tempDir, file)))
        );
        await fs.rmdir(tempDir);
    } catch (error) {
        console.error('Cleanup error:', error);
    }
}

// Check if required compilers/interpreters are installed
async function checkDependencies() {
    const checks = {
        cpp: 'g++ --version',
        python: 'python3 --version',
        java: 'javac -version',
        node: 'node --version'
    };
    
    const results = {};
    
    for (const [lang, command] of Object.entries(checks)) {
        try {
            await execPromise(command);
            results[lang] = true;
        } catch (error) {
            results[lang] = false;
            console.warn(`${lang} not available:`, error.message);
        }
    }
    
    return results;
}

module.exports = {
    setupCodeExecutionHandlers,
    checkDependencies
};
