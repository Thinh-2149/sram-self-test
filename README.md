# SRAM Self-Test Controller

A four-pass controller writes 00, reads 00, writes FF and reads FF across 16 addresses. The synthesizable 16×8 demonstration memory includes a selectable stuck-bit fault. Start again after completion to rerun the scan.

[Interactive demo](https://thinh-2149.github.io/sram-self-test/) · [GitHub Actions](https://github.com/Thinh-2149/sram-self-test/actions/workflows/verify.yml)

## Block diagram

```mermaid
flowchart LR
    n0["Pass sequencer"]
    n1["16-word test memory"]
    n2["Read comparator"]
    n3["First failure"]
    n0 --> n1 --> n2 --> n3
```

## Signal interface

| Signal | Direction | Width | Meaning |
| --- | --- | ---: | --- |
| `clk` | Input | 1 | Rising-edge clock. |
| `rst` | Input | 1 | Synchronous active-high reset. |
| `start` | Input | 1 | Begin a scan while idle. |
| `fault_enable` | Input | 1 | Enable the educational stuck-bit injector. |
| `fault_addr` | Input | 4 | Fault address. |
| `fault_bit` | Input | 3 | Selected bit. |
| `stuck_value` | Input | 1 | Forced bit value. |
| `busy` | Output | 1 | Scan active. |
| `done` | Output | 1 | Scan finished; cleared by the next start. |
| `failed` | Output | 1 | First mismatch latched. |
| `address` | Output | 4 | Address under test or failing address. |
| `pass_id` | Output | 2 | Current pass. |
| `expected_byte` | Output | 8 | Expected pattern. |
| `observed` | Output | 8 | First failing physical value. |

All sequential state changes on the rising edge of `clk`. Assert `rst` high across a rising edge to reset the controller. Inputs are assumed synchronous in this educational design.

## Try the lab

- **Healthy array.** Four passes, 64 accesses.
- **Stuck low.** Bit 2 at 05 reads FB instead of FF.
- **Last cell stuck high.** Bit 7 at 0F reads 80 instead of 00.

The live controls use an independent JavaScript model. Open **Recorded RTL samples** for post-edge values written by the SystemVerilog testbench. Hardware ports are hexadecimal, and the cycle counter is decimal. The sample viewer lets you choose any contiguous window from the run.

## Reproduce

On Ubuntu, install Icarus Verilog, Yosys, Node.js and Bash. From the repository root run:

```sh
bash verify.sh
python3 -m http.server 8000 --directory dist
```

Open `http://localhost:8000`. The self-checking testbench stops on the first mismatch. The script also synthesizes the design and checks the netlist with Yosys. The **rtl-verification** Actions artifact includes `trace.vcd`, CSV and JSON samples, simulation and synthesis logs, and the synthesized JSON netlist. After deployment, a browser check opens the public page at 390 px, runs the three scenarios, checks the source link and opens the recorded samples.
