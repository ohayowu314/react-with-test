import { useEffect, useState } from 'react';
import { api } from './api/client';

export default function App() {
  const [status, setStatus] = useState<string>('checking...');
  const [echo, setEcho] = useState<unknown>(null);
  const [some, setSome] = useState<string>('Hello Flask!');
  const [items, setItems] = useState<{ id: number, name: string }[]>([]);

  useEffect(() => {
    api.health().then(h => setStatus(h.status)).catch(err => setStatus(err.message));
  }, []);

  useEffect(() => {
    api.getItems().then(o => setItems(o)).catch(err => setStatus(err.message));
  }, []);

  const sendEcho = async () => {
    const result = await api.echo({ msg: some });
    console.log("fire");

    setEcho(result.received);
  };
  const addItem = async () => {
    await api.addItem(some);
    api.getItems().then(o => setItems(o)).catch(err => setStatus(err.message));
  };

  return (
    <div style={{ padding: 24 }}>
      <h1>React + Flask</h1>
      <p>Health: {status}</p>
      <button onClick={sendEcho} data-testid='post_echo'>POST /api/echo</button>
      <input role='input' type="text" value={some} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSome(e.target.value)} />
      <pre role='show'>{JSON.stringify(echo, null, 2)}</pre>

      <button onClick={addItem} data-testid='post_items'>POST /api/items</button>
      <ul>
        {items.map(item => (
          <li key={item.id}>{item.id}: {item.name}</li>
        ))}
      </ul>
    </div>
  );
}