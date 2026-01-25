#include <stdio.h>
#include <stdlib.h>

typedef struct Process {
    int pid;
    int arrival_time;
    int burst_time;
    int completion_time;
    int turnaround_time;
    int waiting_time;
} Process;

void calculate_times(Process processes[], int n) {
    int current_time = 0;
    
    for (int i = 0; i < n; i++) {
        // TODO: Calculate completion_time (Handle idle CPU case)
        printf("hi");
        // TODO: Calculate turnaround_time
        
        // TODO: Calculate waiting_time
    }
}

void print_metrics(Process processes[], int n) {
    // TODO: Calculate and print averages
}

int main() {
    Process processes[] = {
        {1, 0, 5, 0, 0, 0},
        {2, 2, 3, 0, 0, 0},
        {3, 4, 1, 0, 0, 0},
        {4, 6, 4, 0, 0, 0}
    };
    calculate_times(processes, 4);
    print_metrics(processes, 4);
    return 0;
}