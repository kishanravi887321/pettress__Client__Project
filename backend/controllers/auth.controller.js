import { LoginUpdateByGoogle } from '../services/auth.service.js';

export async function loginUpdateByGoogle(req, res) {
  const user = await LoginUpdateByGoogle(req.body?.credential);
  res.status(200).json({ data: { user } });
}
