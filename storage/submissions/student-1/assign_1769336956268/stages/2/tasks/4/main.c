void sjf_non_preemptive(Process processes[], int n) {
    int current_time = 0;
    int completed_count = 0;
    
    while (completed_count < n) {
        int shortest_idx = -1;
        int shortest_burst = 99999;
        
        for (int i = 0; i < n; i++) {
            // BUG: Check this tie-breaking condition carefully
            if (!processes[i].completed && processes[i].arrival_time <= current_time) {
                if (processes[i].burst_time <= shortest_burst) {
                    shortest_burst = processes[i].burst_time;
                    shortest_idx = i;
                }
            }
        }
        if (shortest_idx != -1) {
            // ... execution logic
        }
    }
}