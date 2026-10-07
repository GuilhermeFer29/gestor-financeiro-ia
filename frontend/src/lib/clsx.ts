/** Mini-helper para compor classes condicionalmente sem depender de uma lib externa. */
export default function clsx(...args: Array<string | false | null | undefined>): string {
  return args.filter(Boolean).join(' ')
}
