from rest_framework import serializers


class TripRequestSerializer(serializers.Serializer):
    current_location = serializers.CharField(
        max_length=255, allow_blank=False, trim_whitespace=True
    )
    pickup_location = serializers.CharField(
        max_length=255, allow_blank=False, trim_whitespace=True
    )
    dropoff_location = serializers.CharField(
        max_length=255, allow_blank=False, trim_whitespace=True
    )
    cycle_hours_used = serializers.FloatField(min_value=0.0, max_value=70.0)
