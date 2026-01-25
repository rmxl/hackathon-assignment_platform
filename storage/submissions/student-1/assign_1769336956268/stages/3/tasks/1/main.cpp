#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdbool.h>

// Forward declaration
struct PCB;

// --- Process Control Block (PCB) ---
// Represents the state of a process.
typedef struct PCB {
    int pid;              // Process ID
    int parent_pid;       // Parent Process ID
    char name[50];        // Process name (for simulation)

    // Simplified process image components
    int program_counter;  // Simulates instruction pointer
    // For simplicity, we'll just use an integer to represent register values.
    // In a real system, this would be an array of registers.
    int registers[8];     // Simulates general-purpose registers

    // Simplified memory representation
    // In a real OS, this would be a complex memory management structure.
    // For this simulation, we'll use a simple array representing code and data.
    char* memory;
    size_t memory_size;

    // File descriptors (simplified)
    // We'll use a simple array of integers, where -1 means closed.
    int file_descriptors[16]; // Max 16 open file descriptors

    // State of the process (e.g., Running, Ready, Waiting, Terminated)
    enum {
        RUNNING,
        READY,
        TERMINATED
    } state;

    // Pointer to the next PCB in a list (e.g., ready queue, process table)
    struct PCB* next;
} PCB;

// --- Global Process Table ---
// A simple linked list to manage all PCBs.
PCB* process_table_head = NULL;
int next_pid = 1; // Counter for assigning unique PIDs

// --- Helper Functions ---

// Creates a new PCB
PCB* create_pcb(const char* name, size_t initial_memory_size) {
    PCB* new_pcb = (PCB*)malloc(sizeof(PCB));
    if (!new_pcb) {
        perror("Failed to allocate memory for PCB");
        return NULL;
    }

    new_pcb->pid = next_pid++;
    new_pcb->parent_pid = -1; // No parent initially
    strncpy(new_pcb->name, name, sizeof(new_pcb->name) - 1);
    new_pcb->name[sizeof(new_pcb->name) - 1] = '\0';

    new_pcb->program_counter = 0;
    for (int i = 0; i < 8; i++) {
        new_pcb->registers[i] = 0; // Initialize registers to 0
    }

    // Allocate memory for the process image
    new_pcb->memory_size = initial_memory_size;
    if (initial_memory_size > 0) {
        new_pcb->memory = (char*)malloc(initial_memory_size);
        if (!new_pcb->memory) {
            perror("Failed to allocate memory for process image");
            free(new_pcb);
            return NULL;
        }
        memset(new_pcb->memory, 0, initial_memory_size); // Initialize memory to 0
    } else {
        new_pcb->memory = NULL;
    }


    // Initialize file descriptors
    for (int i = 0; i < 16; i++) {
        new_pcb->file_descriptors[i] = -1; // -1 indicates closed
    }
    // Simulate standard input, output, error for simplicity
    new_pcb->file_descriptors[0] = 0; // stdin (simulated)
    new_pcb->file_descriptors[1] = 1; // stdout (simulated)
    new_pcb->file_descriptors[2] = 2; // stderr (simulated)

    new_pcb->state = READY; // New processes start in READY state
    new_pcb->next = NULL;

    // Add to the process table
    if (!process_table_head) {
        process_table_head = new_pcb;
    } else {
        PCB* current = process_table_head;
        while (current->next) {
            current = current->next;
        }
        current->next = new_pcb;
    }

    printf("Created PCB for process '%s' (PID: %d)\n", new_pcb->name, new_pcb->pid);
    return new_pcb;
}

// Finds a PCB by its PID
PCB* find_pcb_by_pid(int pid) {
    PCB* current = process_table_head;
    while (current) {
        if (current->pid == pid) {
            return current;
        }
        current = current->next;
    }
    return NULL; // Not found
}

// Removes a PCB from the process table and frees its resources
void remove_pcb(PCB* pcb_to_remove) {
    if (!pcb_to_remove) return;

    printf("Terminating process '%s' (PID: %d)...\n", pcb_to_remove->name, pcb_to_remove->pid);

    // Remove from the process table linked list
    PCB* current = process_table_head;
    PCB* prev = NULL;
    while (current) {
        if (current == pcb_to_remove) {
            if (prev) {
                prev->next = current->next;
            } else {
                process_table_head = current->next;
            }
            break;
        }
        prev = current;
        current = current->next;
    }

    // Free process-specific resources
    if (pcb_to_remove->memory) {
        free(pcb_to_remove->memory);
        pcb_to_remove->memory = NULL;
    }
    free(pcb_to_remove);
    printf("PCB for PID %d removed and resources freed.\n", pcb_to_remove->pid);
}

// Closes all file descriptors for a PCB (simulated)
void close_all_fds(PCB* pcb) {
    if (!pcb) return;
    printf("Closing all file descriptors for PID %d...\n", pcb->pid);
    for (int i = 0; i < 16; i++) {
        if (pcb->file_descriptors[i] != -1) {
            printf("  Closing FD %d\n", i);
            pcb->file_descriptors[i] = -1;
        }
    }
}


// --- Fork Simulation ---
// Simulates the fork() system call. Creates a new process that is a copy
// of the calling process.
PCB* simulate_fork() {
    PCB* parent_pcb = find_pcb_by_pid(getpid()); // Get the current process's PCB
    if (!parent_pcb) {
        fprintf(stderr, "Error: Current process PCB not found for fork!\n");
        return NULL;
    }

    // Create a new PCB for the child process
    PCB* child_pcb = (PCB*)malloc(sizeof(PCB));
    if (!child_pcb) {
        perror("Failed to allocate memory for child PCB");
        return NULL;
    }

    // Copy parent's information (except PID, which will be unique)
    child_pcb->pid = next_pid++; // Assign a new PID
    child_pcb->parent_pid = parent_pcb->pid;
    snprintf(child_pcb->name, sizeof(child_pcb->name), "%s_child", parent_pcb->name);

    child_pcb->program_counter = parent_pcb->program_counter; // Copy PC
    memcpy(child_pcb->registers, parent_pcb->registers, sizeof(parent_pcb->registers)); // Copy registers

    // Copy memory: this is a critical decision. A full copy (COW - Copy-On-Write is more complex)
    // For simplicity here, we perform a full copy of the memory.
    child_pcb->memory_size = parent_pcb->memory_size;
    if (parent_pcb->memory_size > 0) {
        child_pcb->memory = (char*)malloc(child_pcb->memory_size);
        if (!child_pcb->memory) {
            perror("Failed to allocate memory for child process image");
            free(child_pcb);
            return NULL;
        }
        memcpy(child_pcb->memory, parent_pcb->memory, child_pcb->memory_size);
    } else {
        child_pcb->memory = NULL;
    }

    // Copy file descriptors. For simplicity, we copy the file descriptor table.
    // In a real system, file descriptors often point to shared kernel structures,
    // and operations like `dup()` create new entries pointing to the same underlying file.
    memcpy(child_pcb->file_descriptors, parent_pcb->file_descriptors, sizeof(parent_pcb->file_descriptors));

    child_pcb->state = READY; // Child starts in READY state
    child_pcb->next = NULL;

    // Add the new child PCB to the process table
    PCB* current = process_table_head;
    if (!current) {
        process_table_head = child_pcb;
    } else {
        while (current->next) {
            current = current->next;
        }
        current->next = child_pcb;
    }

    printf("Forked: New child process '%s' (PID: %d) created from parent PID %d\n",
           child_pcb->name, child_pcb->pid, parent_pcb->pid);

    return child_pcb; // Return the PCB of the newly created child process
}

// --- Exec Simulation ---
// Simulates the exec() family of system calls. Replaces the current process's
// image with a new program.
// For simplicity, we'll assume `program_name` is a string that contains
// the "code" and "data" for the new program. We'll represent this as
// simple ASCII strings.
// This is a very simplified model. Real exec() is much more complex.
bool simulate_exec(const char* program_name, const char* program_content, size_t program_content_size) {
    PCB* current_pcb = find_pcb_by_pid(getpid()); // Get the current process's PCB
    if (!current_pcb) {
        fprintf(stderr, "Error: Current process PCB not found for exec!\n");
        return false;
    }

    printf("Executing: Replacing image for PID %d ('%s') with program '%s'...\n",
           current_pcb->pid, current_pcb->name, program_name);

    // 1. Free existing memory
    if (current_pcb->memory) {
        free(current_pcb->memory);
        current_pcb->memory = NULL;
        current_pcb->memory_size = 0;
    }

    // 2. Allocate new memory for the new program image
    current_pcb->memory_size = program_content_size;
    current_pcb->memory = (char*)malloc(current_pcb->memory_size);
    if (!current_pcb->memory) {
        perror("Failed to allocate memory for new program image");
        // In a real exec, this would likely cause process termination.
        // For simulation, we can try to revert or just report failure.
        // Let's reset to a minimal state.
        current_pcb->memory_size = 0;
        current_pcb->state = TERMINATED; // Mark as failed/terminated
        return false;
    }

    // 3. Load the new program content into the allocated memory
    memcpy(current_pcb->memory, program_content, program_content_size);

    // 4. Reset process state to reflect the new program
    // - Program Counter: Usually reset to the entry point of the new program.
    //   For simulation, we'll reset it to 0.
    current_pcb->program_counter = 0;

    // - Registers: Typically reset to initial values.
    for (int i = 0; i < 8; i++) {
        current_pcb->registers[i] = 0;
    }

    // - Name: Can be updated, but we'll keep the original name for simplicity
    //   or optionally update it. Let's update it.
    strncpy(current_pcb->name, program_name, sizeof(current_pcb->name) - 1);
    current_pcb->name[sizeof(current_pcb->name) - 1] = '\0';

    // - File Descriptors: Usually preserved across exec(), unless specific flags are used.
    //   We'll preserve them.

    // - State: Remains RUNNING or READY, depending on scheduler. We'll assume READY.
    current_pcb->state = READY;

    printf("Exec successful: PID %d ('%s') now running new image. Memory size: %zu bytes.\n",
           current_pcb->pid, current_pcb->name, current_pcb->memory_size);

    return true;
}


// --- Simulation of running a process ---
// This function simulates a single step of a process execution.
void simulate_process_step(PCB* pcb) {
    if (!pcb || pcb->state != READY) {
        //printf("Process %d is not ready to run.\n", pcb ? pcb->pid : -1);
        return;
    }

    pcb->state = RUNNING; // Mark as running for this step
    printf("  [PID %d, '%s'] Running. PC: %d, Mem[PC]: %d\n",
           pcb->pid, pcb->name, pcb->program_counter,
           (pcb->memory && pcb->program_counter < pcb->memory_size) ? (int)pcb->memory[pcb->program_counter] : -1);

    // Simulate executing an instruction by incrementing PC.
    // In a real system, this would involve fetching, decoding, and executing.
    // For simulation, we just advance the PC.
    pcb->program_counter++;

    // Simple heuristic: if PC goes beyond memory, consider the process "finished"
    // for this simulation step, or it might crash.
    if (pcb->program_counter >= pcb->memory_size) {
        printf("  [PID %d, '%s'] Reached end of simulated program.\n", pcb->pid, pcb->name);
        pcb->state = TERMINATED; // Mark as terminated
        // In a real OS, this would trigger a cleanup and potentially a signal to parent.
    } else {
        pcb->state = READY; // Back to ready for next scheduling opportunity
    }
}

// Simulates the scheduler picking processes to run
void simulate_scheduler(int num_steps) {
    printf("\n--- Starting Scheduler Simulation (%d steps) ---\n", num_steps);
    for (int step = 0; step < num_steps; ++step) {
        printf("--- Scheduler Step %d ---\n", step + 1);
        PCB* current = process_table_head;
        while (current) {
            simulate_process_step(current);
            current = current->next;
        }

        // Clean up terminated processes
        PCB* temp = process_table_head;
        PCB* prev = NULL;
        while (temp) {
            if (temp->state == TERMINATED) {
                printf("Scheduler detected terminated process PID %d. Cleaning up...\n", temp->pid);
                PCB* to_remove = temp;
                if (prev) {
                    prev->next = temp->next;
                } else {
                    process_table_head = temp->next;
                }
                // In a real OS, child termination signals parent. We'll just remove for now.
                // If a process has children, they might become orphaned and adopted by init.
                remove_pcb(to_remove);
                temp = prev ? prev->next : process_table_head; // Re-evaluate from current position
            } else {
                prev = temp;
                temp = temp->next;
            }
        }
    }
    printf("--- Scheduler Simulation Finished ---\n");
}


// --- Mock getpid() for simulation ---
// In a real system, getpid() would query the OS. Here, we assume the currently
// executing process has its PCB in `current_running_pcb_for_sim`.
// This is a simplification to make fork/exec work within a single thread.
PCB* current_running_pcb_for_sim = NULL;

int getpid() {
    if (current_running_pcb_for_sim) {
        return current_running_pcb_for_sim->pid;
    }
    return -1; // Indicate error or not running in simulation context
}


// --- Main Simulation Entry Point ---
int main() {
    printf("--- Starting Fork/Exec Simulation ---\n");

    // Create an initial process (e.g., "init" or "main_program")
    PCB* main_process = create_pcb("main_program", 1024); // 1KB initial memory
    if (!main_process) return 1;
    current_running_pcb_for_sim = main_process; // Set current running process for sim

    // Simulate some initial instructions for main_program
    if (main_process->memory) {
        memset(main_process->memory, 'A', main_process->memory_size); // Fill with 'A'
        main_process->memory[10] = 'B'; // Some other data
    }

    // --- Test Fork ---
    printf("\n--- Testing Fork ---\n");
    PCB* child_process = simulate_fork();
    if (child_process) {
        printf("Parent (PID %d) successfully forked Child (PID %d).\n", getpid(), child_process->pid);

        // Simulate a few steps where parent and child might run concurrently
        // We need to switch `current_running_pcb_for_sim` to simulate context switching.
        // This is a very coarse simulation. A real scheduler manages this.

        // Parent's turn
        current_running_pcb_for_sim = main_process;
        simulate_process_step(current_running_pcb_for_sim);

        // Child's turn
        current_running_pcb_for_sim = child_process;
        simulate_process_step(current_running_pcb_for_sim);

        // Parent's turn again
        current_running_pcb_for_sim = main_process;
        simulate_process_step(current_running_pcb_for_sim);

        // Child's turn again
        current_running_pcb_for_sim = child_process;
        simulate_process_step(current_running_pcb_for_sim);
    } else {
        fprintf(stderr, "Fork failed.\n");
    }

    // --- Test Exec ---
    printf("\n--- Testing Exec ---\n");
    const char* new_program_content = "This is the content of the new program.";
    size_t new_program_size = strlen(new_program_content) + 1; // +1 for null terminator

    // Let's exec in the *child* process first.
    // Temporarily set the child as the currently running process for exec.
    current_running_pcb_for_sim = child_process;
    if (simulate_exec("new_program", new_program_content, new_program_size)) {
        printf("Child process (PID %d) successfully executed 'new_program'.\n", child_process->pid);

        // Now, let's simulate the parent process performing exec on itself.
        // Reset current_running_pcb_for_sim to the parent.
        current_running_pcb_for_sim = main_process;
        const char* another_program_content = "Another program, shorter.";
        size_t another_program_size = strlen(another_program_content) + 1;

        if (simulate_exec("another_program", another_program_content, another_program_size)) {
            printf("Main process (PID %d) successfully executed 'another_program'.\n", main_process->pid);
        } else {
            fprintf(stderr, "Exec on main_program failed.\n");
        }
    } else {
        fprintf(stderr, "Exec on child process failed.\n");
    }

    // --- Full Scheduler Simulation ---
    printf("\n--- Running Full Scheduler Simulation ---\n");
    // Reset current_running_pcb_for_sim to the initial process for scheduler to pick up.
    current_running_pcb_for_sim = process_table_head; // Start with the first process in the table

    // Add a couple more processes to make it interesting
    PCB* proc3 = create_pcb("proc3", 512);
    if (proc3) {
        if (proc3->memory) memset(proc3->memory, 'C', proc3->memory_size);
    }
    PCB* proc4 = create_pcb("proc4", 256);
    if (proc4) {
        if (proc4->memory) memset(proc4->memory, 'D', proc4->memory_size);
    }

    // Run scheduler for a number of steps
    simulate_scheduler(10); // Run 10 scheduler cycles

    // --- Cleanup ---
    printf("\n--- Cleaning up remaining processes ---\n");
    PCB* current = process_table_head;
    while (current) {
        PCB* next = current->next;
        // We need to ensure the getpid() simulation is handled correctly
        // when we manually remove PCBs. For the sake of this example,
        // we'll just free them without needing to call getpid() on them.
        printf("Manually freeing PCB for PID %d.\n", current->pid);
        // Temporarily set current_running_pcb_for_sim to avoid getpid() issues during removal loop
        PCB* temp_current_for_sim = current_running_pcb_for_sim;
        current_running_pcb_for_sim = current;
        remove_pcb(current);
        current_running_pcb_for_sim = temp_current_for_sim; // Restore
        current = next;
        
    }
    process_table_head = NULL; // Ensure table is empty
    printf("--- Simulation Finished ---\n");

    return 0;
}