`timescale 1ns/1ps
module test;
    logic clk;
    logic rst;
    logic start;
    logic fault_enable;
    logic [3:0] fault_addr;
    logic [2:0] fault_bit;
    logic stuck_value;
    logic busy;
    logic done;
    logic failed;
    logic [3:0] address;
    logic [1:0] pass_id;
    logic [7:0] expected_byte;
    logic [7:0] observed;
    sram_self_test dut(.*);
    integer csv, cycle=0, checks=0, i;
    task tick;
        begin
            #4; clk=1; #1; cycle=cycle+1;
            $fwrite(csv,"%0d,%0h,%0h,%0h,%0h,%0h,%0h,%0h,%0h,%0h,%0h,%0h,%0h\n",cycle,start,fault_enable,fault_addr,fault_bit,stuck_value,busy,done,failed,address,pass_id,expected_byte,observed);
            #4; clk=0; #1;
        end
    endtask
    task check(input logic passed, input string message);
        begin
            checks=checks+1;
            if(passed !== 1'b1) $fatal(1,"Cycle %0d: %s",cycle,message);
        end
    endtask
integer accesses;
task scan;
    begin
        start=1; tick; start=0; accesses=0;
        while(busy && accesses<65) begin tick; accesses=accesses+1; end
        check(done && !busy,"scan terminates");
    end
endtask
    initial begin
        $dumpfile("build/trace.vcd"); $dumpvars(0,test);
        csv=$fopen("build/samples.csv","w");
        if(!csv) $fatal(1,"Cannot open sample file");
        $fdisplay(csv,"cycle,start,fault_enable,fault_addr,fault_bit,stuck_value,busy,done,failed,address,pass_id,expected_byte,observed");
        clk=0; rst=1; start=0; fault_enable=0; fault_addr=0; fault_bit=0; stuck_value=0;
        tick; rst=0;
        scan; check(!failed && accesses==64,"all four passes");
        fault_enable=1; fault_addr=5; fault_bit=2; stuck_value=0; scan;
        check(failed && address==5 && expected_byte==255 && observed==251,"stuck low");
        fault_addr=15; fault_bit=7; stuck_value=1; scan;
        check(failed && address==15 && expected_byte==0 && observed==128,"last cell stuck high");
        $display("PASS: %0d checks, %0d clock edges",checks,cycle);
        $fclose(csv); $finish;
    end
    initial begin #1000000; $fatal(1,"Testbench timeout"); end
endmodule
