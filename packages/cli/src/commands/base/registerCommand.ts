import { program, Command } from "commander";

type Fn = (p: Command) => Command | void;
// 负责插件的注册
export function registerCommand(fn: Fn) {
  const result = fn(program);
  // 如果函数返回了 Command 对象，则添加它
  if (result instanceof Command) {
    program.addCommand(result);
  }
  // 如果函数内部已经调用了 program.command()，则不需要再 addCommand
}
