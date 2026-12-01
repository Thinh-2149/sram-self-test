module sram_self_test(
    input logic clk,
    input logic rst,
    input logic start,
    input logic fault_enable,
    input logic [3:0] fault_addr,
    input logic [2:0] fault_bit,
    input logic stuck_value,
    output logic busy,
    output logic done,
    output logic failed,
    output logic [3:0] address,
    output logic [1:0] pass_id,
    output logic [7:0] expected_byte,
    output logic [7:0] observed
);
logic [7:0] memory[0:15];
wire [7:0] mask = 8'b1<<fault_bit;
wire inject_fault = fault_enable && address==fault_addr;
function automatic [7:0] physical(input [7:0] value, input bit inject, input bit stuck, input [7:0] bit_mask);
    physical = !inject ? value : stuck ? value|bit_mask : value&~bit_mask;
endfunction
assign expected_byte = pass_id[1] ? 8'hff : 8'h00;
wire [7:0] reading = physical(memory[address],inject_fault,stuck_value,mask);
always_ff @(posedge clk) begin
    if(rst) begin busy<=0; done<=0; failed<=0; address<=0; pass_id<=0; observed<=0; end
    else if(start && !busy) begin
        busy<=1; done<=0; failed<=0; address<=0; pass_id<=0; observed<=0;
    end else if(busy) begin
        if(!pass_id[0]) memory[address]<=physical(expected_byte,inject_fault,stuck_value,mask);
        if(pass_id[0] && reading!=expected_byte) begin
            observed<=reading; failed<=1; busy<=0; done<=1;
        end else if(address==15 && pass_id==3) begin busy<=0; done<=1; end
        else begin
            address<=address+1'b1;
            if(address==15) pass_id<=pass_id+1'b1;
        end
    end
end
endmodule
