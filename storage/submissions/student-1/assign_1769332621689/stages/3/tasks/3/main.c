#include <stdio.h>
#include <pthread.h>
#include <unistd.h>

int ready_queue[10];
int queue_size = 0;
pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;

void* producer(void* arg) {
    for (int i = 0; i < 5; i++) {
        // RACE CONDITION: queue_size is not protected
        ready_queue[queue_size] = i;
        queue_size++;
        printf("Added process %d\n", i);
        usleep(100);
    }
    return NULL;
}