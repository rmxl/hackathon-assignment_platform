#include <stdio.h>
#define MAX_MESSAGES 10

typedef struct {
    int sender; 
    int receiver;
    char msg[50];
} Message;

int send_message(int from, int to, char* msg) {
    // TODO: Add to queue
}

int receive_message(int pid, char* buffer) {
    // TODO: Scan for message to `pid`, return sender ID
}