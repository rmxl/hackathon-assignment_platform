public class KVStore<K, V> {
    private Map<K, V> store = new HashMap<>();

    public void put(K key, V value) {
        // TODO: Implement with validation. Throw IllegalArgumentException on null key.
    }

    public Optional<V> get(K key) {
        // TODO: Implement
        return Optional.empty();
    }
}