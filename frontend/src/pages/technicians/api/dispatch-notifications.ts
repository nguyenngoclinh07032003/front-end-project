export interface AssignmentNotification {
  appointmentId: string;
  channels: ('PUSH' | 'SMS' | 'ZALO')[];
}

export async function notifyAssignment(
  _params: AssignmentNotification,
): Promise<{ success: boolean; appointmentId: string }> {
  void _params;
  throw new Error(
    'Chức năng gửi thông báo chưa được tích hợp với backend. Chưa có thông báo nào được gửi.',
  );
}
