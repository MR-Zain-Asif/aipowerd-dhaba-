"""Domain exceptions mapped to friendly HTTP responses."""


class DhabaError(Exception):
    status_code: int = 400


class UsernameTaken(DhabaError):
    status_code = 409

    def __init__(self, username: str):
        super().__init__(f"The name {username} is already taken")


class LoginFailed(DhabaError):
    status_code = 401

    def __init__(self):
        super().__init__("Wrong phone/email or password")


class LoginRequired(DhabaError):
    status_code = 401

    def __init__(self):
        super().__init__("Please log in first")


class BadOrder(DhabaError):
    status_code = 400


class PaymentFailed(DhabaError):
    status_code = 502

    def __init__(self, order_id: int):
        self.order_id = order_id
        super().__init__(f"Payment failed for order {order_id}")
