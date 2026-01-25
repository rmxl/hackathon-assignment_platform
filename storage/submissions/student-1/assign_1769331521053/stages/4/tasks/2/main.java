public void removeNode(Node n) {
    if (n.prev != null) n.prev.next = n.next;
    if (n.next != null) n.next.prev = n.prev;
    // BUG: n is removed from chain but n.next and n.prev still hold refs?
    // Actually, look at the map removal.
}