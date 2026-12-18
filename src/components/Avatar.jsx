// Círculo con la inicial; el color pastel sale del nombre.
export default function Avatar({ name, size = 38 }) {
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, background: `hsl(${h} 80% 90%)`, color: `hsl(${h} 55% 32%)` }}
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  )
}
