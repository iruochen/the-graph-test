import { Address, BigInt } from "@graphprotocol/graph-ts";
import { Transfer as TransferEvent } from "../generated/MyToken/MyToken";
import { Transfer, User } from "../generated/schema";

const ADDRESS_ZERO = "0x0000000000000000000000000000000000000000";

export function handleTransfer(event: TransferEvent): void {
  let entity = new Transfer(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  );
  entity.from = event.params.from;
  entity.to = event.params.to;
  entity.value = event.params.value;

  entity.blockNumber = event.block.number;
  entity.blockTimestamp = event.block.timestamp;
  entity.transactionHash = event.transaction.hash;

  entity.save();

  updateUserBalance(event.params.from, event.params.to, event.params.value);
}

function updateUserBalance(from: Address, to: Address, value: BigInt): void {
  if (from.toHex() != ADDRESS_ZERO) {
    let userFrom = User.load(from.toHex());
    if (!userFrom) {
      userFrom = new User(from.toHex());
      userFrom.balance = BigInt.fromI32(0);
    }

    userFrom.balance = userFrom.balance.minus(value);
    userFrom.save();
  }
  if (to.toHex() != ADDRESS_ZERO) {
    let userTo = User.load(to.toHex());
    if (!userTo) {
      userTo = new User(to.toHex());
      userTo.balance = BigInt.fromI32(0);
    }

    userTo.balance = userTo.balance.plus(value);
    userTo.save();
  }
}
