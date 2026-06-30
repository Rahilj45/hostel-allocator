type Gender = "Male" | "Female";

type Hostel = {
  name: string;
  roomNumber: string;
  capacity: number;
  type: Gender;
};

type Participant = {
  name: string;
  gender: Gender;
};

type Allocation = {
  participantName: string;
  gender: string;
  allottedHostel: string;
  allottedRoom: string;
};

function roomKey(hostel: Hostel): string {
  return `${hostel.name}:${hostel.roomNumber}`;
}

export function allocateRooms(
  hostels: Hostel[],
  participants: Participant[],
): Allocation[] {
  const occupancy = new Map<string, number>();

  for (const hostel of hostels) {
    occupancy.set(roomKey(hostel), 0);
  }

  return participants.map((participant) => {
    const match = hostels.find(
      (hostel) =>
        hostel.type === participant.gender &&
        (occupancy.get(roomKey(hostel)) ?? 0) < hostel.capacity,
    );

    if (!match) {
      return {
        participantName: participant.name,
        gender: participant.gender,
        allottedHostel: "Unallocated",
        allottedRoom: "Unallocated",
      };
    }

    const key = roomKey(match);
    occupancy.set(key, (occupancy.get(key) ?? 0) + 1);

    return {
      participantName: participant.name,
      gender: participant.gender,
      allottedHostel: match.name,
      allottedRoom: match.roomNumber,
    };
  });
}
