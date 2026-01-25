#include <stdio.h>
#include <stdbool.h>

#define MAX 10
#define TIME_QUANTUM 2

typedef struct {
    int pid;
    int burst_time;
    int remaining_time;
} Process;

void round_robin(Process processes[], int n) {
    int time = 0;
    int completed = 0;
    
    while (completed < n) {
        for (int i = 0; i < n; i++) {
            if (processes[i].remaining_time > 0) {
                if (processes[i].remaining_time > TIME_QUANTUM) {
                    time = time + TIME_QUANTUM;
                    // BUG: This operator is wrong
                    processes[i].remaining_time =- TIME_QUANTUM;
                } else {
                    // BUG check logic here
                    time = time + processes[i].burst_time;
                    processes[i].remaining_time = 0;
                    completed++;
                    printf("Process %d completed at time %d\n", processes[i].pid, time);
                }
            }
        }
    }
}