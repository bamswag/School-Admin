from rest_framework.exceptions import ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.utils.urls import replace_query_param


def positive_integer(request, parameter, default):
    value = request.query_params.get(parameter)
    if value is None:
        return default
    try:
        if value.isascii() and value.isdecimal() and (number := int(value)) > 0:
            return number
    except ValueError:
        pass
    raise ValidationError({parameter: "Enter a positive integer."})


class StudentListPagination(PageNumberPagination):
    page_size = 25
    page_size_query_param = "page_size"
    max_page_size = 50

    def get_page_size(self, request):
        if self.page_query_param not in request.query_params and self.page_size_query_param not in request.query_params:
            return None
        return min(positive_integer(request, self.page_size_query_param, self.page_size), self.max_page_size)

    def get_page_number(self, request, paginator):
        return positive_integer(request, self.page_query_param, 1)

    def get_previous_link(self):
        if not self.page.has_previous():
            return None
        # The first-page link must still opt into pagination.
        return replace_query_param(
            self.request.build_absolute_uri(), self.page_query_param, self.page.previous_page_number()
        )


class AuditHistoryPagination(PageNumberPagination):
    page_size = 25

    def get_page_number(self, request, paginator):
        return positive_integer(request, self.page_query_param, 1)
