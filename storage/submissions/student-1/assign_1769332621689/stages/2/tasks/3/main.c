#include <stdio.h>
#include <limits.h>
#include <stdbool.h>

typedef struct {
    int pid;
    int arrival_time;
    int burst_time;
    int priority;  // Lower is higher priority
    int remaining_time;
    int waiting_time;
    int last_age_time;
} Process;

void priority_scheduler_with_aging(Process processes[], int n) {
    int time = 0;
    int completed = 0;
    // TODO: Main scheduling loop
    // 1. Find highest priority process available at time `time`
    // 2. Run for 1 unit
    // 3. Increment counters
    // 4. Age waiting processes every 5 units
}