#include <stdio.h>
#define MAX_PROCESSES 5

typedef struct {
    int pid;
    int valid;
} ProcessEntry;

typedef struct {
    ProcessEntry entries[MAX_PROCESSES];
    int head;
    int tail;
    int count;
} ProcessTable;

int add_process(ProcessTable* pt, int pid) {
    // TODO: Add process ring buffer logic
}