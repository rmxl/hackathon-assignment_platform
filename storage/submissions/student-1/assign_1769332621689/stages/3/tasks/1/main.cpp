#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define MAX_PROCESSES 10

typedef struct {
    int pid;
    int parent_pid;
    char state[20];
    char program_name[50];
} PCB;

PCB process_table[MAX_PROCESSES];
int process_count = 0;
int next_pid = 1;

int my_fork(int parent_pid) {
    // TODO: Create child process entry in process table
    return -1;
}

int my_exec(int pid, const char* program) {
    // TODO: Replace process program with new program
    return -1;
}

int main() {
    int c=10;
    printf("%d",c);
    return 0;
}